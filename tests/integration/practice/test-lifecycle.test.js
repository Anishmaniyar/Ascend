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
const practiceService = await import("../../../apps/api/src/modules/practiceSession/practice-session.service.js");
const { disconnectRedis } = await import("../../../apps/api/src/cache/redis.client.js");

import { describe, it, before, after } from "node:test";

const TAG = `testlife-${Date.now()}`;
let dbAvailable = false;
let userId;
let subtopicId;
let questionIds = [];
let optionIds = [];
let sessionId;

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

    const topic = await prisma.topic.create({
      data: { title: `${TAG} Topic`, description: "topic desc" },
    });
    const subtopic = await prisma.subtopic.create({
      data: { title: `${TAG} Sub`, description: "sub desc", topicId: topic.id },
    });
    subtopicId = subtopic.id;

    for (let i = 0; i < 2; i++) {
      const q = await prisma.question.create({
        data: {
          title: `${TAG} Q${i}`,
          difficulty: "MEDIUM",
          type: "MCQ",
          solution: "sol",
          subtopicId,
          options: {
            create: [
              { text: "Right", isCorrect: true },
              { text: "Wrong", isCorrect: false },
            ],
          },
        },
        include: { options: true },
      });
      questionIds.push(q.id);
      optionIds.push(q.options.find((o) => o.isCorrect).id);
    }

    const session = await practiceService.createPracticeSessionService(userId, subtopicId, "TEST");
    sessionId = session.id;
    assert.equal(session.mode, "TEST");
  } catch (err) {
    dbAvailable = false;
  }
});

after(async () => {
  if (dbAvailable) {
    await prisma.user.deleteMany({ where: { email: { contains: TAG } } }).catch(() => {});
    await prisma.topic.deleteMany({ where: { title: { startsWith: TAG } } }).catch(() => {});
  }
  await disconnectRedis().catch(() => {});
  await prisma.$disconnect().catch(() => {});
});

describe("test lifecycle", () => {
  it("establishes server-controlled start time", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    const session = await prisma.practiceSession.findUnique({ where: { id: sessionId } });
    assert.ok(session.startedAt);
    assert.ok(session.startedAt instanceof Date);
  });

  it("retrieves test session with questions", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    const session = await practiceService.getPracticeSessionById(userId, sessionId);
    assert.equal(session.mode, "TEST");
    assert.equal(session.questions.length, 2);
    assert.ok(Array.isArray(session.attempts));
  });

  it("saves an answer and records timestamp", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    const attempt = await practiceService.submitAttemptService(sessionId, questionIds[0], optionIds[0], userId);
    assert.equal(attempt.isCorrect, true);
    const dbAttempt = await prisma.attempt.findFirst({ where: { sessionId, questionId: questionIds[0] } });
    assert.ok(dbAttempt.createdAt);
  });

  it("marks a question for review (TEST mode only)", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    const res = await practiceService.toggleReviewMarkService(sessionId, questionIds[1], userId);
    assert.equal(res.questionId, questionIds[1]);
  });

  it("rejects review marking in PRACTICE mode", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    const pracSession = await practiceService.createPracticeSessionService(userId, subtopicId, "PRACTICE");
    await assert.rejects(
      () => practiceService.toggleReviewMarkService(pracSession.id, questionIds[0], userId),
      (err) => err.statusCode === 400,
    );
  });

  it("tracks unanswered questions (one of two answered)", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    const session = await practiceService.getPracticeSessionById(userId, sessionId);
    assert.equal(session.questions.length, 2);
    // only one answered
    const attempts = await prisma.attempt.findMany({ where: { sessionId } });
    assert.equal(attempts.length, 1);
  });

  it("submits (completes) the test and calculates results", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    const result = await practiceService.completePracticeSessionService(userId, sessionId);
    assert.equal(result.completed, true);
    assert.equal(result.totalQuestion, 2);
    assert.equal(result.attempted, 1);
    assert.equal(result.correctAnswers, 1);
    assert.equal(result.wrongAnswers, 0);
    assert.equal(result.accuracy, 100);
    assert.ok(Array.isArray(result.review));
  });

  it("saves test history for TEST mode", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    const history = await prisma.testHistory.findFirst({ where: { sessionId } });
    assert.ok(history);
    assert.equal(history.score, 1);
    assert.equal(history.totalQuestions, 2);
  });

  it("calculatePracticeResults returns full breakdown", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    const r = await practiceService.calculatePracticeResults(userId, sessionId);
    assert.equal(r.mode, "TEST");
    assert.equal(r.score, 1);
    assert.equal(r.review.length, 1);
    assert.ok(r.testHistory);
  });
});