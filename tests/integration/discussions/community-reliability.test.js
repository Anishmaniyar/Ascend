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
const discussionService = await import("../../../apps/api/src/modules/discussions/discussion.service.js");
const { disconnectRedis } = await import("../../../apps/api/src/cache/redis.client.js");

import { describe, it, before, after } from "node:test";

const TAG = `crel-${Date.now()}`;
let dbAvailable = false;
let userId;
let otherUserId;
let discussionId;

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
    const d = await discussionService.createDiscussionService(userId, {
      title: `${TAG} Discussion`,
      content: "content for reliability tests",
      tag: "tag",
    });
    discussionId = d.id;
  } catch (err) {
    dbAvailable = false;
  }
});

after(async () => {
  if (dbAvailable) {
    await prisma.user.deleteMany({ where: { email: { contains: TAG } } }).catch(() => {});
    await prisma.discussion.deleteMany({ where: { title: { startsWith: TAG } } }).catch(() => {});
  }
  await disconnectRedis().catch(() => {});
  await prisma.$disconnect().catch(() => {});
});

describe("community reliability", () => {
  it("handles concurrent likes without duplicates", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    const results = await Promise.allSettled([
      discussionService.likeDiscussionService(discussionId, userId),
      discussionService.likeDiscussionService(discussionId, userId),
    ]);
    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");
    assert.equal(fulfilled.length, 1);
    assert.equal(rejected.length, 1);
    assert.equal(rejected[0].reason.statusCode, 409);
  });

  it("rejects empty comment content", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    await assert.rejects(
      () => discussionService.createCommentService(discussionId, userId, "   "),
      (err) => err.statusCode === 400,
    );
  });

  it("rejects reply to missing comment", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    await assert.rejects(
      () => discussionService.createReplyService("nonexistent-id", userId, "hi"),
      (err) => err.statusCode === 404,
    );
  });

  it("rejects empty reply content", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    const c = await discussionService.createCommentService(discussionId, userId, "valid comment");
    await assert.rejects(
      () => discussionService.createReplyService(c.id, userId, ""),
      (err) => err.statusCode === 400,
    );
  });

  it("does not leak private user info in discussion details", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    const d = await discussionService.getDiscussionService(discussionId, userId);
    assert.equal(d.authorEmail, undefined);
    assert.equal(d.userId, undefined);
  });
});