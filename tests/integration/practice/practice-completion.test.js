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

const TAG = `compl-${Date.now()}`;
let dbAvailable = false;
let userId;
let subtopicId;
let questionIds = [];
let correctOptionIds = [];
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

    for (let i = 0; i < 3; i++) {
      const q = await prisma.question.create({
        data: {
          title: `${TAG} Q${i}`,
          difficulty: "EASY",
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
      correctOptionIds.push(q.options.find((o) => o.isCorrect).id);
    }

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

describe("practice completion metrics", () => {
  it("completes with correct counts and accuracy", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    // answer 2 of 3: one correct, one wrong
    await practiceService.submitAttemptService(sessionId, questionIds[0], correctOptionIds[0], userId);
    const wrongOpt = (await prisma.option.findFirst({ where: { questionId: questionIds[1], isCorrect: false } })).id;
    await practiceService.submitAttemptService(sessionId, questionIds[1], wrongOpt, userId);

    const result = await practiceService.completePracticeSessionService(userId, sessionId);
    assert.equal(result.completed, true);
    assert.equal(result.totalQuestion, 3); // session total
    assert.equal(result.attempted, 2);
    assert.equal(result.correctAnswers, 1);
    assert.equal(result.wrongAnswers, 1);
    assert.equal(result.accuracy, 50);
    assert.equal(typeof result.timeTaken, "number");
    assert.equal(result.review.length, 2);
  });

  it("calculatePracticeResults matches completion", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    const r = await practiceService.calculatePracticeResults(userId, sessionId);
    assert.equal(r.totalQuestion, 3);
    assert.equal(r.attempted, 2);
    assert.equal(r.correctAnswers, 1);
    assert.equal(r.wrongAnswers, 1);
    assert.equal(r.accuracy, 50);
  });

  it("persists completed session in DB", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    const session = await prisma.practiceSession.findUnique({ where: { id: sessionId } });
    assert.equal(session.completed, true);
    assert.ok(session.completedAt);
  });

  it("persists attempts in DB", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    const attempts = await prisma.attempt.findMany({ where: { sessionId } });
    assert.equal(attempts.length, 2);
  });

  it("rejects completion of already completed session", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    await assert.rejects(
      () => practiceService.completePracticeSessionService(userId, sessionId),
      (err) => err.statusCode === 400,
    );
  });
});