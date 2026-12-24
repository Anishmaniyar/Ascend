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

const TAG = `tokentest-${Date.now()}`;
let dbAvailable = false;
let user;

before(async () => {
  try {
    const role = await prisma.role.findUnique({ where: { name: "USER" } });
    if (!role) throw new Error("USER role not seeded");
    user = await prisma.user.create({
      data: { name: "TokenTest", email: `${TAG}@example.com`, roleId: role.id },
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

describe("refresh token validation", () => {
  it("rejects a missing refresh token", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    await assert.rejects(
      () => authService.refreshSession(undefined),
      (err) => err.statusCode === 401,
    );
  });

  it("rejects a tampered refresh token", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    const tampered = "a".repeat(96);
    await assert.rejects(
      () => authService.refreshSession(tampered),
      (err) => err.statusCode === 401,
    );
  });

  it("rejects an expired session", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    const refresh2 = generateRefreshToken();
    await authRepository.createAuthSession({
      userId: user.id,
      refreshTokenHash: refresh2.tokenHash,
      expiresAt: new Date(Date.now() - 1000),
    });
    await assert.rejects(
      () => authService.refreshSession(refresh2.token),
      (err) => err.statusCode === 401,
    );
  });
});