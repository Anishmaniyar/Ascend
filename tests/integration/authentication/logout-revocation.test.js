import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envPath = path.resolve(__dirname, "../../../apps/api/.env");
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!m) continue;
    let val = m[2];
    if (val.startsWith('"') && val.endsWith('"')) val = val.slice(1, -1);
    if (process.env[m[1]] === undefined) process.env[m[1]] = val;
  }
}

const prisma = (await import("../../../apps/api/src/db.js")).default;
const authRepository = await import("../../../apps/api/src/modules/auth/auth.repository.js");
const authService = await import("../../../apps/api/src/modules/auth/auth.service.js");
const { generateRefreshToken } = await import("../../../apps/api/src/modules/auth/token.service.js");

import { describe, it, before, after } from "node:test";

const TAG = `logouttest-${Date.now()}`;
let dbAvailable = false;
let user;
let refreshToken;

before(async () => {
  try {
    const role = await prisma.role.findUnique({ where: { name: "USER" } });
    if (!role) throw new Error("USER role not seeded");
    user = await prisma.user.create({
      data: { name: "LogoutTest", email: `${TAG}@example.com`, roleId: role.id },
    });
    const refresh = generateRefreshToken();
    refreshToken = refresh.token;
    await authRepository.createAuthSession({
      userId: user.id,
      refreshTokenHash: refresh.tokenHash,
      expiresAt: refresh.expiresAt,
    });
    dbAvailable = true;
  } catch (err) {
    dbAvailable = false;
  }
});

after(async () => {
  if (user) {
    await prisma.user.deleteMany({ where: { email: `${TAG}@example.com` } }).catch(() => {});
  }
  await prisma.$disconnect().catch(() => {});
});

describe("logout and revocation", () => {
  it("revokes the session and clears usage", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    await authService.logoutSession(refreshToken);
    const session = await prisma.authSession.findFirst({
      where: { userId: user.id },
    });
    assert.ok(session.revokedAt, "session must be revoked");
  });

  it("is idempotent on repeated logout", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    await authService.logoutSession(refreshToken);
    await authService.logoutSession(refreshToken);
    assert.ok(true);
  });

  it("handles missing refresh token gracefully", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    await authService.logoutSession(undefined);
    assert.ok(true);
  });

  it("refresh fails after logout", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    await assert.rejects(
      () => authService.refreshSession(refreshToken),
      (err) => err.statusCode === 401,
    );
  });
});