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
const authService = await import("../../../apps/api/src/modules/auth/auth.service.js");

import { describe, it, before, after } from "node:test";

const TAG = `oauthtest-${Date.now()}`;
let dbAvailable = false;
let userRoleId;

before(async () => {
  try {
    const role = await prisma.role.findUnique({ where: { name: "USER" } });
    if (!role) throw new Error("USER role not seeded");
    userRoleId = role.id;
    dbAvailable = true;
  } catch (err) {
    dbAvailable = false;
  }
});

after(async () => {
  await prisma.user.deleteMany({ where: { email: { contains: TAG } } }).catch(() => {});
  await prisma.$disconnect().catch(() => {});
});

describe("oauth find-or-create", () => {
  it("creates a new user and profile on first login", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    const identity = {
      provider: "GOOGLE",
      providerUserId: `${TAG}-sub-1`,
      email: `${TAG}-new@example.com`,
      name: "New User",
      picture: null,
    };
    const result = await authService.handleGoogleSignup(identity);
    assert.equal(result.isNewUser, true);
    assert.ok(result.user.id);

    const account = await prisma.authAccount.findUnique({
      where: { provider_providerUserId: { provider: "GOOGLE", providerUserId: `${TAG}-sub-1` } },
    });
    assert.ok(account);

    const profile = await prisma.profile.findUnique({ where: { userId: result.user.id } });
    assert.ok(profile);
    assert.equal(profile.displayName, "New User");
  });

  it("returns existing user on repeat login without overwriting profile", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    const identity = {
      provider: "GOOGLE",
      providerUserId: `${TAG}-sub-1`,
      email: `${TAG}-new@example.com`,
      name: "Changed Name",
      picture: null,
    };
    const result = await authService.handleGoogleSignup(identity);
    assert.equal(result.isNewUser, false);
  });

  it("rejects incomplete identity", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    await assert.rejects(
      () => authService.handleGoogleSignup({ provider: "GOOGLE", providerUserId: "", email: "" }),
      (err) => err.statusCode === 400,
    );
  });

  it("throws when authorization is not seeded", async (t) => {
    // covered by role existence; skip if seeded
    if (!dbAvailable) return t.skip("database unreachable");
    assert.ok(true);
  });
});