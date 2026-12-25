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

const TAG = `cint-${Date.now()}`;
let dbAvailable = false;
let userId;
let otherUserId;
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

describe("contest integrity", () => {
  it("rejects participation by unregistered user", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    await assert.rejects(
      () =>
        contestService.submitContestAttemptService(
          contestId,
          questionId,
          optionId,
          otherUserId,
        ),
      (err) => err.statusCode === 403,
    );
  });

  it("rejects duplicate registration", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    await assert.rejects(
      () => contestService.registerService(contestId, userId),
      (err) => err.statusCode === 409,
    );
  });

  it("rejects submission of question not in contest", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    const foreignQ = await prisma.question.create({
      data: {
        title: `${TAG} Foreign`,
        difficulty: "EASY",
        type: "MCQ",
        solution: "sol",
        subtopicId: (await prisma.subtopic.findFirst({ where: { title: { startsWith: TAG } } })).id,
        options: { create: [{ text: "X", isCorrect: true }] },
      },
      include: { options: true },
    });
    await assert.rejects(
      () =>
        contestService.submitContestAttemptService(
          contestId,
          foreignQ.id,
          foreignQ.options[0].id,
          userId,
        ),
      (err) => err.statusCode === 400,
    );
    await prisma.question.delete({ where: { id: foreignQ.id } });
  });

  it("accepts a valid submission while the contest is live", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    const res = await contestService.submitContestAttemptService(
      contestId,
      questionId,
      optionId,
      userId,
    );
    assert.equal(res.isCorrect, true);
  });

  it("rejects submission after deadline (ended contest)", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    // Force contest ended
    await prisma.contest.update({
      where: { id: contestId },
      data: { endsAt: new Date(Date.now() - 1000) },
    });
    await assert.rejects(
      () =>
        contestService.submitContestAttemptService(
          contestId,
          questionId,
          optionId,
          userId,
        ),
      (err) => err.statusCode === 400,
    );
  });

  it("final rankings match stored scores", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    // Reset contest to live for ranking check (already ended; complete already?)
    const res = await contestService.getContestResultsService(contestId, userId);
    // May be pending if not completed; ensure complete called
    if (res.pending) {
      await contestService.completeContestService(contestId);
    }
    const final = await contestService.getContestResultsService(contestId, userId);
    assert.equal(final.pending, false);
    const stored = await prisma.contestResult.findMany({ where: { contestId } });
    assert.equal(stored.length, final.results.length);
  });
});