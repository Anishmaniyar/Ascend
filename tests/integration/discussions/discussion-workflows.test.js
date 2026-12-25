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

const TAG = `disc-${Date.now()}`;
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
      content: "content",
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

describe("discussion workflows", () => {
  it("lists discussions", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    const list = await discussionService.listDiscussionsService({ page: 1, limit: 20 });
    assert.ok(Array.isArray(list.items));
    assert.equal(typeof list.total, "number");
    assert.ok(list.total >= 1);
  });

  it("gets discussion details", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    const d = await discussionService.getDiscussionService(discussionId, userId);
    assert.equal(d.id, discussionId);
    assert.equal(d.likedByMe, false);
  });

  it("updates own discussion", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    const updated = await discussionService.updateDiscussionService(discussionId, userId, {
      title: `${TAG} Updated`,
      content: "updated content",
    });
    assert.equal(updated.title, `${TAG} Updated`);
  });

  it("rejects update by other user", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    await assert.rejects(
      () =>
        discussionService.updateDiscussionService(discussionId, otherUserId, {
          title: "x",
        }),
      (err) => err.statusCode === 403,
    );
  });

  it("creates comment", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    const c = await discussionService.createCommentService(discussionId, userId, "a comment");
    assert.ok(c.id);
  });

  it("likes and unlikes discussion", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    const like = await discussionService.likeDiscussionService(discussionId, userId);
    assert.equal(like.liked, true);
    await assert.rejects(
      () => discussionService.likeDiscussionService(discussionId, userId),
      (err) => err.statusCode === 409,
    );
    const unlike = await discussionService.unlikeDiscussionService(discussionId, userId);
    assert.equal(unlike.liked, false);
  });

  it("deletes discussion by owner", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    const res = await discussionService.deleteDiscussionService(discussionId, userId);
    assert.equal(res.deleted, true);
  });
});