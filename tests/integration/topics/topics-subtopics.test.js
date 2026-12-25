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
const topicService = await import("../../../apps/api/src/modules/topics/topic.service.js");
const { disconnectRedis } = await import("../../../apps/api/src/cache/redis.client.js");
const questionService = await import("../../../apps/api/src/modules/questions/question.service.js");

import { describe, it, before, after } from "node:test";

const TAG = `topicsub-${Date.now()}`;
let dbAvailable = false;
let topicId;
let subtopicId;
let questionId;

before(async () => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    dbAvailable = true;

    const topic = await prisma.topic.create({
      data: { title: `${TAG} Topic Alpha`, description: "Topic description for tests" },
    });
    topicId = topic.id;

    const subtopic = await prisma.subtopic.create({
      data: { title: `${TAG} Subtopic One`, description: "Subtopic description", topicId },
    });
    subtopicId = subtopic.id;

    const question = await prisma.question.create({
      data: {
        title: `${TAG} Question 1`,
        difficulty: "EASY",
        type: "MCQ",
        solution: "Solution text",
        subtopicId,
        options: {
          create: [
            { text: "Option A", isCorrect: true },
            { text: "Option B", isCorrect: false },
          ],
        },
      },
    });
    questionId = question.id;
  } catch (err) {
    dbAvailable = false;
  }
});

after(async () => {
  if (dbAvailable) {
    await prisma.question.deleteMany({ where: { subtopicId } }).catch(() => {});
    await prisma.subtopic.deleteMany({ where: { topicId } }).catch(() => {});
    await prisma.topic.deleteMany({ where: { id: topicId } }).catch(() => {});
  }
  await disconnectRedis().catch(() => {});
  await prisma.$disconnect().catch(() => {});
});

describe("topics and subtopics read workflows", () => {
  it("lists topics with subtopic shells and question counts", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    const topics = await topicService.getAllTopics();
    assert.ok(Array.isArray(topics));
    const mine = topics.find((tp) => tp.id === topicId);
    assert.ok(mine, "created topic should be listed");
    assert.ok(Array.isArray(mine.subtopics));
    const sub = mine.subtopics.find((s) => s.id === subtopicId);
    assert.ok(sub, "subtopic shell should be present");
    assert.equal(sub._count.questions, 1);
  });

  it("returns subtopics for a topic with question counts", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    const subs = await topicService.getSubTopicById(topicId);
    assert.ok(Array.isArray(subs));
    const mine = subs.find((s) => s.id === subtopicId);
    assert.ok(mine);
    assert.equal(mine.questionCount, 1);
    assert.equal(mine._count.questions, 1);
  });

  it("returns questions for a subtopic with options", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    const res = await questionService.getQuestions(subtopicId);
    const list = Array.isArray(res) ? res : res.data;
    assert.ok(Array.isArray(list));
    const q = list.find((x) => x.id === questionId);
    assert.ok(q, "created question should be listed");
    assert.ok(Array.isArray(q.options) && q.options.length === 2);
  });

  it("handles empty subtopic (no questions)", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    const emptySub = await prisma.subtopic.create({
      data: { title: `${TAG} Empty Sub`, description: "Empty", topicId },
    });
    const res = await questionService.getQuestions(emptySub.id);
    const list = Array.isArray(res) ? res : res.data;
    assert.deepEqual(list, []);
    await prisma.subtopic.delete({ where: { id: emptySub.id } });
  });

  it("returns empty list for unknown topic id", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    const subs = await topicService.getSubTopicById("00000000-0000-0000-0000-000000000000");
    assert.deepEqual(subs, []);
  });

  it("topics are ordered by title ascending", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    const topics = await topicService.getAllTopics();
    const titles = topics.map((tp) => tp.title);
    const sorted = [...titles].sort((a, b) => a.localeCompare(b));
    assert.deepEqual(titles, sorted);
  });
});