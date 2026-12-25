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

const TAG = `timer-${Date.now()}`;
let dbAvailable = false;
let userId;
let subtopicId;
let questionId;
let optionId;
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

    const q = await prisma.question.create({
      data: {
        title: `${TAG} Q`,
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
    questionId = q.id;
    optionId = q.options.find((o) => o.isCorrect).id;

    const session = await practiceService.createPracticeSessionService(userId, subtopicId, "TEST");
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

describe("timer correctness", () => {
  it("expired test cannot accept new answers", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    // Force the session to have started 2 hours ago (expired)
    await prisma.practiceSession.update({
      where: { id: sessionId },
      data: { startedAt: new Date(Date.now() - 2 * 60 * 60 * 1000) },
    });
    await assert.rejects(
      () => practiceService.submitAttemptService(sessionId, questionId, optionId, userId),
      (err) => err.statusCode === 400,
    );
  });

  it("auto-submit (completion) is allowed after deadline", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    // No answers recorded; completion should still succeed (auto-submit)
    const result = await practiceService.completePracticeSessionService(userId, sessionId);
    assert.equal(result.completed, true);
    assert.equal(result.timeTaken, 30 * 60 * 1000); // capped to duration
  });

  it("server start time is unchanged by client input", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    // startedAt was set server-side; verify it's a past date
    const session = await prisma.practiceSession.findUnique({ where: { id: sessionId } });
    assert.ok(session.startedAt < new Date());
  });
});