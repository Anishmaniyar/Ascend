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
const adminService = await import("../../../apps/api/src/modules/admin/admin.service.js");
const { disconnectRedis } = await import("../../../apps/api/src/cache/redis.client.js");

import { describe, it, before, after } from "node:test";

const TAG = `adm-${Date.now()}`;
let dbAvailable = false;
let topicId;
let subtopicId;

before(async () => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    dbAvailable = true;
  } catch (err) {
    dbAvailable = false;
  }
});

after(async () => {
  if (dbAvailable) {
    await prisma.topic.deleteMany({ where: { title: { startsWith: TAG } } }).catch(() => {});
  }
  await disconnectRedis().catch(() => {});
  await prisma.$disconnect().catch(() => {});
});

describe("admin content management", () => {
  it("creates a topic", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    const topic = await adminService.createTopicService(`${TAG} Topic`, "desc");
    topicId = topic.id;
    assert.equal(topic.title, `${TAG} Topic`);
  });

  it("rejects duplicate topic title", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    await assert.rejects(
      () => adminService.createTopicService(`${TAG} Topic`, "desc"),
      (err) => err.statusCode === 409,
    );
  });

  it("creates subtopic under topic", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    const sub = await adminService.createSubTopicService(`${TAG} Sub`, "desc", topicId);
    subtopicId = sub.id;
    assert.equal(sub.topicId, topicId);
  });

  it("rejects subtopic with missing topic", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    await assert.rejects(
      () => adminService.createSubTopicService(`${TAG} Sub2`, "desc", "nonexistent"),
      (err) => err.statusCode === 404,
    );
  });

  it("rejects question without exactly one correct option", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    await assert.rejects(
      () =>
        adminService.createQuestionService(
          `${TAG} Q`,
          "EASY",
          "MCQ",
          "sol",
          subtopicId,
          [
            { text: "A", isCorrect: true },
            { text: "B", isCorrect: true },
          ],
        ),
      (err) => err.statusCode === 400,
    );
  });

  it("creates valid question with one correct option", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    const q = await adminService.createQuestionService(
      `${TAG} Q valid`,
      "EASY",
      "MCQ",
      "sol",
      subtopicId,
      [
        { text: "Right", isCorrect: true },
        { text: "Wrong", isCorrect: false },
      ],
    );
    assert.ok(q.id);
    assert.equal(q.options.filter((o) => o.isCorrect).length, 1);
  });
});