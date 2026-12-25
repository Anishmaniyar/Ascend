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
const leaderboardService = await import("../../../apps/api/src/modules/leaderboard/leaderboard.service.js");
const { disconnectRedis } = await import("../../../apps/api/src/cache/redis.client.js");

import { describe, it, before, after } from "node:test";

const TAG = `conc-${Date.now()}`;
let dbAvailable = false;
let userId;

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
  } catch (err) {
    dbAvailable = false;
  }
});

after(async () => {
  if (dbAvailable) {
    await prisma.user.deleteMany({ where: { email: { contains: TAG } } }).catch(() => {});
  }
  await disconnectRedis().catch(() => {});
  await prisma.$disconnect().catch(() => {});
});

describe("concurrency and idempotency", () => {
  it("XP award is idempotent under retries", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    const a = await leaderboardService.awardXP(userId, 10, "correct_answer", "practice_attempt", "sess-1", "q-1");
    const b = await leaderboardService.awardXP(userId, 10, "correct_answer", "practice_attempt", "sess-1", "q-1");
    assert.equal(a.alreadyAwarded, false);
    assert.equal(b.alreadyAwarded, true);
    const count = await prisma.xPLedger.count({
      where: { userId, reason: "correct_answer", source: "practice_attempt", sessionId: "sess-1", questionId: "q-1" },
    });
    assert.equal(count, 1);
  });

  it("concurrent XP awards produce a single ledger row", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    const results = await Promise.allSettled([
      leaderboardService.awardXP(userId, 20, "session_complete", "practice_session", "sess-2"),
      leaderboardService.awardXP(userId, 20, "session_complete", "practice_session", "sess-2"),
    ]);
    assert.ok(results.every((r) => r.status === "fulfilled"));
    const count = await prisma.xPLedger.count({
      where: { userId, reason: "session_complete", source: "practice_session", sessionId: "sess-2" },
    });
    assert.equal(count, 1);
  });

  it("duplicate attempt on same session/question is rejected by unique constraint", async (t) => {
    if (!dbAvailable) return t.skip("database unreachable");
    // Create minimal graph: topic -> subtopic -> question/option -> session
    const topic = await prisma.topic.create({ data: { title: `${TAG} T`, description: "d" } });
    const sub = await prisma.subtopic.create({ data: { title: `${TAG} S`, description: "d", topicId: topic.id } });
    const q = await prisma.question.create({
      data: {
        title: `${TAG} Q`, difficulty: "EASY", type: "MCQ", solution: "s", subtopicId: sub.id,
        options: { create: [{ text: "A", isCorrect: true }, { text: "B", isCorrect: false }] },
      },
      include: { options: true },
    });
    const opt = q.options[0];
    const session = await prisma.practiceSession.create({ data: { userId, subtopicId: sub.id, mode: "PRACTICE" } });
    await prisma.attempt.create({
      data: { userId, sessionId: session.id, questionId: q.id, selectedOptionId: opt.id, isCorrect: true },
    });
    await assert.rejects(
      () => prisma.attempt.create({
        data: { userId, sessionId: session.id, questionId: q.id, selectedOptionId: opt.id, isCorrect: true },
      }),
      (err) => err.code === "P2002",
    );
  });
});