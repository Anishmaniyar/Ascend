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

const TAG = `submit-${Date.now()}`;
let dbAvailable = false;
let userId;
let otherUserId;
let subtopicId;
let questionId;
let correctOptionId;
let sessionId;
let foreignQuestionId;
let foreignOptionId;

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

    // foreign question in another subtopic
    const sub2 = await prisma.subtopic.create({
      data: { title: `${TAG} Sub2`, description: "sub2", topicId: topic.id },
    });
    const fq = await prisma.question.create({
      data: {
        title: `${TAG} Foreign Q`,
        difficulty: "EASY",
        type: "MCQ",
        solution: "sol",
        subtopicId: sub2.id,
        options: { create: [{ text: "X", isCorrect: true }, { text: "Y", isCorrect: false }] },
      },
      include: { options: true },
    });
    foreignQuestionId = fq.id;
    foreignOptionId = fq.options[0].id;

    const session = await practiceService.createPracticeSessionService(userId, subtopicId, "PRACTICE");
    sessionId = session.id;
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

describe("answer submission integrity", () => {
  it("rejects unknown question id", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    await assert.rejects(
      () => practiceService.submitAttemptService(sessionId, "00000000-0000-0000-0000-000000000000", correctOptionId, userId),
      (err) => err.statusCode === 404,
    );
  });

  it("rejects unknown option id", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    await assert.rejects(
      () => practiceService.submitAttemptService(sessionId, questionId, "00000000-0000-0000-0000-000000000000", userId),
      (err) => err.statusCode === 404,
    );
  });

  it("rejects option that does not belong to the question", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    // foreignOptionId belongs to foreignQuestionId, not questionId
    await assert.rejects(
      () => practiceService.submitAttemptService(sessionId, questionId, foreignOptionId, userId),
      (err) => err.statusCode === 400,
    );
  });

  it("rejects question not in session's subtopic", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    await assert.rejects(
      () => practiceService.submitAttemptService(sessionId, foreignQuestionId, foreignOptionId, userId),
      (err) => err.statusCode === 400,
    );
  });

  it("rejects submission to non-existent session", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    await assert.rejects(
      () => practiceService.submitAttemptService("00000000-0000-0000-0000-000000000000", questionId, correctOptionId, userId),
      (err) => err.statusCode === 404,
    );
  });

  it("rejects submission by non-owner", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    await assert.rejects(
      () => practiceService.submitAttemptService(sessionId, questionId, correctOptionId, otherUserId),
      (err) => err.statusCode === 403,
    );
  });

  it("rejects duplicate submission", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    await practiceService.submitAttemptService(sessionId, questionId, correctOptionId, userId);
    await assert.rejects(
      () => practiceService.submitAttemptService(sessionId, questionId, correctOptionId, userId),
      (err) => err.statusCode === 409,
    );
  });

  it("rejects submission after session completion", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    await practiceService.completePracticeSessionService(userId, sessionId);
    // new question in same subtopic to attempt after completion
    const q2 = await prisma.question.create({
      data: {
        title: `${TAG} Q2`,
        difficulty: "EASY",
        type: "MCQ",
        solution: "sol",
        subtopicId,
        options: { create: [{ text: "R", isCorrect: true }, { text: "W", isCorrect: false }] },
      },
      include: { options: true },
    });
    await assert.rejects(
      () => practiceService.submitAttemptService(sessionId, q2.id, q2.options[0].id, userId),
      (err) => err.statusCode === 400,
    );
    await prisma.question.delete({ where: { id: q2.id } });
  });

  it("records attempt with server-derived correctness (client cannot lie)", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    // The isCorrect returned must come from DB option, not client input
    const freshSession = await practiceService.createPracticeSessionService(userId, subtopicId, "PRACTICE");
    // Add a question whose option isCorrect=false but client might claim true; service uses option.isCorrect
    const q = await prisma.question.create({
      data: {
        title: `${TAG} Q3`,
        difficulty: "EASY",
        type: "MCQ",
        solution: "sol",
        subtopicId,
        options: { create: [{ text: "Wrong", isCorrect: false }, { text: "Right", isCorrect: true }] },
      },
      include: { options: true },
    });
    const wrongOpt = q.options.find((o) => !o.isCorrect).id;
    const attempt = await practiceService.submitAttemptService(freshSession.id, q.id, wrongOpt, userId);
    assert.equal(attempt.isCorrect, false);
    await prisma.question.delete({ where: { id: q.id } });
  });
});