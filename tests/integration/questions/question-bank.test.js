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
const questionService = await import("../../../apps/api/src/modules/questions/question.service.js");
const adminService = await import("../../../apps/api/src/modules/admin/admin.service.js");
const { disconnectRedis } = await import("../../../apps/api/src/cache/redis.client.js");

import { describe, it, before, after } from "node:test";

const TAG = `qbank-${Date.now()}`;
let dbAvailable = false;
let topicId;
let subtopicId;
let questionId;

before(async () => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    dbAvailable = true;
    const topic = await prisma.topic.create({
      data: { title: `${TAG} Topic`, description: "Topic desc for qbank" },
    });
    topicId = topic.id;
    const subtopic = await prisma.subtopic.create({
      data: { title: `${TAG} Subtopic`, description: "Subtopic desc", topicId },
    });
    subtopicId = subtopic.id;
  } catch (err) {
    dbAvailable = false;
  }
});

after(async () => {
  if (dbAvailable) {
    await prisma.question.deleteMany({ where: { subtopicId } }).catch(() => {});
    await prisma.subtopic.deleteMany({ where: { topicId } }).catch(() => {});
    await prisma.topic.delete({ where: { id: topicId } }).catch(() => {});
  }
  await disconnectRedis().catch(() => {});
  await prisma.$disconnect().catch(() => {});
});

describe("question bank", () => {
  it("creates a question with validated options", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    const q = await adminService.createQuestionService(
      `${TAG} Question`,
      "MEDIUM",
      "MCQ",
      "Because it is correct",
      subtopicId,
      [
        { text: "Right", isCorrect: true },
        { text: "Wrong", isCorrect: false },
      ],
    );
    questionId = q.id;
    assert.ok(q.id);
    assert.equal(q.difficulty, "MEDIUM");
    assert.equal(q.type, "MCQ");
  });

  it("rejects question with no correct option", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    await assert.rejects(
      () =>
        adminService.createQuestionService(
          `${TAG} Bad`,
          "EASY",
          "MCQ",
          "sol",
          subtopicId,
          [
            { text: "A", isCorrect: false },
            { text: "B", isCorrect: false },
          ],
        ),
      (err) => err.statusCode === 400,
    );
  });

  it("rejects question with multiple correct options", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    await assert.rejects(
      () =>
        adminService.createQuestionService(
          `${TAG} Bad2`,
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

  it("read path returns options without isCorrect or solution", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    const res = await questionService.getQuestions(subtopicId);
    const list = Array.isArray(res) ? res : res.data;
    const q = list.find((x) => x.id === questionId);
    assert.ok(q);
    assert.equal(q.options.length, 2);
    assert.equal(q.options[0].isCorrect, undefined);
    assert.equal(q.solution, undefined);
  });

  it("updates a question and changes correct answer", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    const updated = await adminService.updateQuestionService(questionId, {
      title: `${TAG} Question Updated`,
      options: [
        { text: "Right", isCorrect: false },
        { text: "Wrong", isCorrect: true },
      ],
    });
    assert.equal(updated.title, `${TAG} Question Updated`);
  });

  it("filters by difficulty", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    const res = await questionService.getQuestions(subtopicId, { difficulty: "HARD" });
    const list = Array.isArray(res) ? res : res.data;
    assert.ok(Array.isArray(list));
    // none created as HARD
    assert.equal(list.filter((q) => q.difficulty === "HARD").length, list.length);
  });

  it("deletes a question", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    await adminService.deleteQuestionService(questionId);
    const found = await prisma.question.findUnique({ where: { id: questionId } });
    assert.equal(found, null);
  });

  it("rejects create for unknown subtopic", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    await assert.rejects(
      () =>
        adminService.createQuestionService(
          `${TAG} X`,
          "EASY",
          "MCQ",
          "sol",
          "00000000-0000-0000-0000-000000000000",
          [
            { text: "A", isCorrect: true },
            { text: "B", isCorrect: false },
          ],
        ),
      (err) => err.statusCode === 404,
    );
  });
});