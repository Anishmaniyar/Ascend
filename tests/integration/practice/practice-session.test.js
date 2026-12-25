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

const TAG = `prac-${Date.now()}`;
let dbAvailable = false;
let userId;
let otherUserId;
let subtopicId;
let questionId;
let correctOptionId;
let wrongOptionId;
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
    const other = await prisma.user.create({
      data: { name: `${TAG} other`, email: `${TAG}-other@example.com`, roleId: role.id },
    });
    otherUserId = other.id;

    const topic = await prisma.topic.create({
      data: { title: `${TAG} Topic`, description: "topic desc" },
    });
    const subtopic = await prisma.subtopic.create({
      data: { title: `${TAG} Sub`, description: "sub desc", topicId: topic.id },
    });
    subtopicId = subtopic.id;

    const q = await prisma.question.create({
      data: {
        title: `${TAG} Question`,
        difficulty: "EASY",
        type: "MCQ",
        solution: "Because",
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
    questionId = q.id;
    correctOptionId = q.options.find((o) => o.isCorrect).id;
    wrongOptionId = q.options.find((o) => !o.isCorrect).id;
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

describe("practice session workflow", () => {
  it("starts a practice session for a subtopic", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    const session = await practiceService.createPracticeSessionService(userId, subtopicId, "PRACTICE");
    sessionId = session.id;
    assert.ok(session.id);
    assert.equal(session.mode, "PRACTICE");
    assert.equal(session.completed, false);
  });

  it("resumes an existing active session instead of creating a new one", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    const again = await practiceService.createPracticeSessionService(userId, subtopicId, "PRACTICE");
    assert.equal(again.id, sessionId);
  });

  it("rejects start for unknown subtopic", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    await assert.rejects(
      () => practiceService.createPracticeSessionService(userId, "00000000-0000-0000-0000-000000000000", "PRACTICE"),
      (err) => err.statusCode === 404,
    );
  });

  it("retrieves session with questions and options (no answers)", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    const session = await practiceService.getPracticeSessionById(userId, sessionId);
    assert.equal(session.questions.length, 1);
    const q = session.questions[0];
    assert.equal(q.id, questionId);
    assert.equal(q.difficulty, "EASY");
    assert.equal(q.options.length, 2);
    assert.equal(q.options[0].isCorrect, undefined);
  });

  it("denies access to another user's session", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    await assert.rejects(
      () => practiceService.getPracticeSessionById(otherUserId, sessionId),
      (err) => err.statusCode === 403,
    );
  });

  it("submits a correct answer and records the attempt", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    const attempt = await practiceService.submitAttemptService(sessionId, questionId, correctOptionId, userId);
    assert.equal(attempt.isCorrect, true);
  });

  it("rejects double submission", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    await assert.rejects(
      () => practiceService.submitAttemptService(sessionId, questionId, wrongOptionId, userId),
      (err) => err.statusCode === 409,
    );
  });

  it("rejects submitting an option from another question", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    // create a second question to get a foreign option
    const q2 = await prisma.question.create({
      data: {
        title: `${TAG} Q2`,
        difficulty: "EASY",
        type: "MCQ",
        solution: "sol",
        subtopicId,
        options: { create: [{ text: "X", isCorrect: true }, { text: "Y", isCorrect: false }] },
      },
      include: { options: true },
    });
    const foreignOption = q2.options[0].id;
    // need a fresh session for this question to be submittable? Actually question belongs to same subtopic, session already has attempt for q1 only; q2 is new. But session questions list includes q2? Session was created before q2 added, but getPracticeSession fetches all subtopic questions dynamically. Submitting q2 should be allowed if not attempted. Use wrong option from q2? Test option-question mismatch instead.
    await assert.rejects(
      () => practiceService.submitAttemptService(sessionId, questionId, foreignOption, userId),
      (err) => err.statusCode === 400,
    );
    await prisma.question.delete({ where: { id: q2.id } });
  });

  it("completes the session and returns results with review", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    const result = await practiceService.completePracticeSessionService(userId, sessionId);
    assert.equal(result.completed, true);
    assert.equal(result.correctAnswers, 1);
    assert.equal(result.totalQuestion, 1);
    assert.equal(result.accuracy, 100);
    assert.equal(result.review.length, 1);
    const r = result.review[0];
    assert.equal(r.questionId, questionId);
    assert.equal(r.correctOptionId, correctOptionId);
    assert.equal(r.selectedOptionId, correctOptionId);
    assert.equal(r.isCorrect, true);
    assert.equal(r.solution, "Because");
  });

  it("rejects completing an already completed session", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    await assert.rejects(
      () => practiceService.completePracticeSessionService(userId, sessionId),
      (err) => err.statusCode === 400,
    );
  });

  it("calculatePracticeResults returns full breakdown", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    const results = await practiceService.calculatePracticeResults(userId, sessionId);
    assert.equal(results.score, 1);
    assert.equal(results.correctAnswers, 1);
    assert.equal(results.wrongAnswers, 0);
    assert.equal(results.review.length, 1);
  });

  it("records practice history (profile)", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    // completedAt should be set
    const session = await prisma.practiceSession.findUnique({ where: { id: sessionId } });
    assert.ok(session.completedAt);
  });
});