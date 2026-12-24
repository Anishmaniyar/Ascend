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

const TAG = `authtest-${Date.now()}`;
let dbAvailable = false;
let user;
let firstRefreshToken;
let firstSessionId;

before(async () => {
  try {
    const role = await prisma.role.findUnique({ where: { name: "USER" } });
    if (!role) throw new Error("USER role not seeded");
    user = await prisma.user.create({
      data: { name: "RefreshTest", email: `${TAG}@example.com`, roleId: role.id },
    });
    const refresh = generateRefreshToken();
    firstRefreshToken = refresh.token;
    const session = await authRepository.createAuthSession({
      userId: user.id,
      refreshTokenHash: refresh.tokenHash,
      expiresAt: refresh.expiresAt,
    });
    firstSessionId = session.id;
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

describe("refresh rotation", () => {
  it("rotates refresh token and revokes the old session", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    const result = await authService.refreshSession(firstRefreshToken);
    assert.equal(typeof result.accessToken, "string");
    assert.equal(typeof result.refreshToken, "string");
    assert.notEqual(result.refreshToken, firstRefreshToken);

    const oldSession = await prisma.authSession.findUnique({ where: { id: firstSessionId } });
    assert.ok(oldSession.revokedAt, "old session must be revoked");

    await assert.rejects(
      () => authService.refreshSession(firstRefreshToken),
      (err) => err.statusCode === 401,
    );
  });

  it("rejects an unknown refresh token", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    await assert.rejects(
      () => authService.refreshSession("0".repeat(96)),
      (err) => err.statusCode === 401,
    );
  });
});