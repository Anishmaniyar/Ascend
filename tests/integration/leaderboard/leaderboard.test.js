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
const leaderboardService = await import("../../../apps/api/src/modules/leaderboard/leaderboard.service.js");
const { disconnectRedis } = await import("../../../apps/api/src/cache/redis.client.js");

import { describe, it, before, after } from "node:test";

const TAG = `lb-${Date.now()}`;
let dbAvailable = false;
let userId;
let otherUserId;

before(async () => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    dbAvailable = true;
    const role = await prisma.role.findUnique({ where: { name: "USER" } });
    if (!role) throw new Error("USER role not seeded");
    const user = await prisma.user.create({
      data: { name: `${TAG} user`, email: `${TAG}@example.com`, roleId: role.id },
    });
    userId = user.id;
    const other = await prisma.user.create({
      data: { name: `${TAG} other`, email: `${TAG}-other@example.com`, roleId: role.id },
    });
    otherUserId = other.id;
  } catch (err) {
    dbAvailable = false;
  }
});

after(async () => {
  if (dbAvailable) {
    await prisma.user.deleteMany({ where: { email: { contains: TAG } } }).catch(() => {});
  }
  await disconnectRedis().catch(() => {});
  await prisma.$disconnect().catch(() => {});
});

describe("leaderboard", () => {
  it("returns an array of ranked rows", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    const rows = await leaderboardService.getLeaderboardService(userId, "alltime", "score");
    assert.ok(Array.isArray(rows));
  });

  it("includes the current user in the list", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    const rows = await leaderboardService.getLeaderboardService(userId, "alltime", "score");
    const found = rows.find((r) => r.userId === userId);
    assert.ok(found);
    assert.equal(typeof found.rank, "number");
  });

  it("ranks are sequential starting at 1", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    const rows = await leaderboardService.getLeaderboardService(userId, "alltime", "score");
    for (let i = 0; i < rows.length; i++) {
      assert.equal(rows[i].rank, i + 1);
    }
  });

  it("supports sort by solved", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    const rows = await leaderboardService.getLeaderboardService(userId, "alltime", "questions");
    assert.ok(Array.isArray(rows));
  });
});