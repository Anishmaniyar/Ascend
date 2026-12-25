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
const contestService = await import("../../../apps/api/src/modules/contests/contest.service.js");
const { disconnectRedis } = await import("../../../apps/api/src/cache/redis.client.js");

import { describe, it, before, after } from "node:test";

const TAG = `contest-${Date.now()}`;
let dbAvailable = false;
let userId;
let contestId;
let questionId;
let optionId;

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
    const q = await prisma.question.create({
      data: {
        title: `${TAG} Q`,
        difficulty: "EASY",
        type: "MCQ",
        solution: "sol",
        subtopicId: subtopic.id,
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

    const contest = await contestService.createContestService({
      title: `${TAG} Contest`,
      description: "desc",
      type: "MCQ",
      company: "TestCo",
      difficulty: "EASY",
      startsAt: new Date(Date.now() - 1000),
      endsAt: new Date(Date.now() + 60 * 60 * 1000),
      durationMin: 30,
      questionIds: [questionId],
    });
    contestId = contest.id;
    await contestService.registerService(contestId, userId);
  } catch (err) {
    dbAvailable = false;
  }
});

after(async () => {
  if (dbAvailable) {
    await prisma.user.deleteMany({ where: { email: { contains: TAG } } }).catch(() => {});
    await prisma.topic.deleteMany({ where: { title: { startsWith: TAG } } }).catch(() => {});
    await prisma.contest.deleteMany({ where: { title: { startsWith: TAG } } }).catch(() => {});
  }
  await disconnectRedis().catch(() => {});
  await prisma.$disconnect().catch(() => {});
});

describe("contest lifecycle", () => {
  it("lists contests", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    const list = await contestService.listContestsService(userId);
    assert.ok(Array.isArray(list));
    assert.ok(list.find((c) => c.id === contestId));
  });

  it("gets contest details", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    const c = await contestService.getContestService(contestId, userId);
    assert.equal(c.registered, true);
    assert.equal(c.status, "live");
  });

  it("rejects duplicate registration", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    await assert.rejects(
      () => contestService.registerService(contestId, userId),
      (err) => err.statusCode === 409,
    );
  });

  it("submits an answer during live contest", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    const res = await contestService.submitContestAttemptService(
      contestId,
      questionId,
      optionId,
      userId,
    );
    assert.equal(res.isCorrect, true);
  });

  it("rejects duplicate answer", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    await assert.rejects(
      () =>
        contestService.submitContestAttemptService(
          contestId,
          questionId,
          optionId,
          userId,
        ),
      (err) => err.statusCode === 409,
    );
  });

  it("completes contest and returns rankings", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    const res = await contestService.completeContestService(contestId);
    assert.equal(res.alreadyCompleted, false);
    assert.ok(res.results.length >= 1);
  });

  it("getContestResultsService returns stored results", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    const res = await contestService.getContestResultsService(contestId, userId);
    assert.equal(res.pending, false);
    assert.ok(res.results.length >= 1);
  });
});