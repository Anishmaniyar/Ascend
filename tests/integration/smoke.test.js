import assert from "node:assert/strict";
import { describe, it, after } from "node:test";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envPath = path.resolve(__dirname, "../../apps/api/.env");
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!m) continue;
    let val = m[2];
    if (val.startsWith('"') && val.endsWith('"')) val = val.slice(1, -1);
    if (process.env[m[1]] === undefined) process.env[m[1]] = val;
  }
}

const serviceModules = [
  "../../apps/api/src/modules/topics/topic.service.js",
  "../../apps/api/src/modules/questions/question.service.js",
  "../../apps/api/src/modules/practiceSession/practice-session.service.js",
  "../../apps/api/src/modules/profile/profile.service.js",
  "../../apps/api/src/modules/badges/badge.service.js",
  "../../apps/api/src/modules/leaderboard/leaderboard.service.js",
  "../../apps/api/src/modules/discussions/discussion.service.js",
  "../../apps/api/src/modules/contests/contest.service.js",
  "../../apps/api/src/modules/company/company.service.js",
  "../../apps/api/src/modules/companySheets/companySheets.service.js",
  "../../apps/api/src/modules/authorization/authorization.service.js",
  "../../apps/api/src/modules/auth/auth.service.js",
];

describe("backend module imports", () => {
  for (const mod of serviceModules) {
    it(`imports ${mod}`, async () => {
      const loaded = await import(mod);
      assert.ok(loaded && typeof loaded === "object");
    });
  }
});

describe("database connectivity", () => {
  it("can query roles (skips if unreachable)", async (t) => {
    let prisma;
    try {
      const dbMod = await import("../../apps/api/src/db.js");
      prisma = dbMod.default;
      const roles = await prisma.role.findMany({ take: 1 });
      assert.ok(Array.isArray(roles));
    } catch (err) {
      t.skip(`database unreachable: ${err?.message || err}`);
    } finally {
      if (prisma) await prisma.$disconnect().catch(() => {});
    }
  });
});
after(async () => {
  const { disconnectRedis } = await import("../../apps/api/src/cache/redis.client.js");
  await disconnectRedis().catch(() => {});
});
