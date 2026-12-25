import prisma from "../../db.js";
import * as LeaderboardRepository from "./leaderboard.repository.js";
import { createClient as createRedis } from "redis";
import { logger } from "../../shared/logger/logger.js";
import {
  withCacheAside,
  invalidateCachePattern,
  CACHE_KEYS,
  CACHE_TTL,
  CACHE_PATTERNS,
} from "../../cache/redis.client.js";
import { LEADERBOARD_KEYS } from "./leaderboard.keys.js";
import {
  OUTBOX_EVENT_TYPES,
  enqueueOutboxEvent,
  applyXpAwardedProjection,
  markOutboxProcessed,
} from "../queues/outbox.service.js";

let redisClient = null;

const getRedis = async () => {
  if (!redisClient) {
    redisClient = createRedis({
      socket: {
        host: process.env.REDIS_HOST || "localhost",
        port: 6379,
      },
    });
    await redisClient.connect();
  }
  return redisClient;
};

// Best-effort Redis update. Redis is a projection; PostgreSQL is the source
// of truth. If Redis is down, the award still succeeds and can be rebuilt.

// XP award rules
const XP_RULES = {
  CORRECT_ANSWER: 10,
  SESSION_COMPLETE: 50,
  TEST_COMPLETE: 100,
  FIRST_BLOOD: 200,
  STREAK_BONUS: 5,
};

// Award XP to a user with idempotency (unique ledger key prevents duplicates).
export const awardXP = async (
  userId,
  delta,
  reason,
  source,
  sessionId = null,
  questionId = null,
) => {
  // Idempotency check (DB unique constraint is the real guard).
  const existingLedgerEntry = await prisma.xPLedger.findFirst({
    where: { userId, reason, source, sessionId, questionId },
  });
  if (existingLedgerEntry) {
    return { alreadyAwarded: true, xp: existingLedgerEntry.delta };
  }

  let outboxEventId = null;
  let alreadyAwarded = false;
  try {
    await prisma.$transaction(async (tx) => {
      const lockKey = [
        userId,
        reason,
        source,
        sessionId ?? "",
        questionId ?? "",
      ].join(":");
      await tx.$queryRaw`SELECT 1::int AS locked FROM (SELECT pg_advisory_xact_lock(hashtext(${lockKey}))) AS lock_acquired`;

      const existing = await tx.xPLedger.findFirst({
        where: { userId, reason, source, sessionId, questionId },
      });
      if (existing) {
        alreadyAwarded = true;
        return;
      }

      await tx.user.update({
        where: { id: userId },
        data: {
          xp: { increment: delta },
          totalXpEarned: { increment: delta },
          xpLastAwardedAt: new Date(),
        },
      });
      await tx.xPLedger.create({
        data: { userId, delta, reason, source, sessionId, questionId },
      });
      // The business change and its async side-effect event commit together.
      const event = await enqueueOutboxEvent(tx, OUTBOX_EVENT_TYPES.XP_AWARDED, {
        userId,
        delta,
      });
      outboxEventId = event.id;
    });
  } catch (err) {
    if (err.code === "P2002") {
      return { alreadyAwarded: true, xp: delta };
    }
    throw err;
  }

  if (alreadyAwarded) {
    return { alreadyAwarded: true, xp: delta };
  }

  // Try to apply the projection immediately for a fresh leaderboard. If it
  // fails, the outbox worker will retry it later.
  try {
    await applyXpAwardedProjection({ userId, delta });
    if (outboxEventId) await markOutboxProcessed(outboxEventId);
  } catch (err) {
    logger.warn({ err: err?.message, outboxEventId }, "Immediate projection failed; outbox will retry");
  }

  logger.info({ userId, delta, reason, source }, "XP awarded");
  return { alreadyAwarded: false, xp: delta };
};

// Get leaderboard rows (PostgreSQL source of truth), short-TTL cached.
export const getLeaderboardService = async (userId, period = "alltime", sort = "score") => {
  const { data } = await withCacheAside(
    CACHE_KEYS.LEADERBOARD(period, sort),
    async () => {
      const repoPeriod = period === "alltime" ? "all" : period;
      const rows = await LeaderboardRepository.aggregateForLeaderboard(
        repoPeriod === "all" ? null : repoPeriod,
      );

      const sorted = [...rows].sort((a, b) => {
        if (sort === "score") return b.score - a.score || a.userId.localeCompare(b.userId);
        if (sort === "questions") return b.solved - a.solved || a.userId.localeCompare(b.userId);
        if (sort === "accuracy") return b.accuracy - a.accuracy || a.userId.localeCompare(b.userId);
        if (sort === "streak") return b.streak - a.streak || a.userId.localeCompare(b.userId);
        return 0;
      });

      return sorted.map((r, i) => ({
        rank: i + 1,
        userId: r.userId,
        name: r.name,
        solved: r.solved,
        accuracy: r.accuracy,
        sessions: r.sessions,
        streak: r.streak,
        score: r.score,
      }));
    },
    CACHE_TTL.LEADERBOARD,
  );
  return data;
};

// Get current user's rank on a specific leaderboard (Redis projection).
export const getUserRank = async (userId, period = "global") => {
  const r = await getRedis();

  const key =
    period === "weekly"
      ? LEADERBOARD_KEYS.weekly()
      : period === "monthly"
        ? LEADERBOARD_KEYS.monthly()
        : LEADERBOARD_KEYS.global();

  const rank = await r.zRevRank(key, userId);
  const total = await r.zCard(key);

  return {
    rank: rank === null ? null : (total - rank) + 1,
    totalUsers: total,
    userScore: rank !== null ? await r.zScore(key, userId) : null,
  };
};

// Get top N users for a specific period (Redis projection).
export const getTopUsers = async (period = "global", limit = 50) => {
  const r = await getRedis();

  const key =
    period === "weekly"
      ? LEADERBOARD_KEYS.weekly()
      : period === "monthly"
        ? LEADERBOARD_KEYS.monthly()
        : LEADERBOARD_KEYS.global();

  const scores = await r.zRevRange(key, 0, limit - 1, { withScores: true });

  return scores.map(([value, score], i) => ({
    rank: i + 1,
    userId: value,
    score,
  }));
};

// Rebuild Redis leaderboards from PostgreSQL (source of truth).
export const rebuildLeaderboards = async () => {
  const r = await getRedis();

  await r.del(LEADERBOARD_KEYS.global());
  await r.del(LEADERBOARD_KEYS.weekly());
  await r.del(LEADERBOARD_KEYS.monthly());

  const users = await prisma.user.findMany({
    select: { id: true, xp: true },
    orderBy: { xp: "desc" },
  });

  for (const user of users) {
    await r.zAdd(LEADERBOARD_KEYS.global(), { score: user.xp, value: user.id });
  }

  const weekStart = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const monthStart = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const weeklyRows = await prisma.$queryRaw`
    SELECT user_id, SUM(delta)::int AS total_xp
    FROM x_p_ledger
    WHERE created_at >= ${weekStart}
    GROUP BY user_id
  `;
  for (const row of weeklyRows) {
    await r.zAdd(LEADERBOARD_KEYS.weekly(), {
      score: row.total_xp,
      value: row.user_id,
    });
  }

  const monthlyRows = await prisma.$queryRaw`
    SELECT user_id, SUM(delta)::int AS total_xp
    FROM x_p_ledger
    WHERE created_at >= ${monthStart}
    GROUP BY user_id
  `;
  for (const row of monthlyRows) {
    await r.zAdd(LEADERBOARD_KEYS.monthly(), {
      score: row.total_xp,
      value: row.user_id,
    });
  }

  await invalidateCachePattern(CACHE_PATTERNS.LEADERBOARD);
  logger.info("Leaderboards rebuilt from PostgreSQL");
};

export const awardCorrectAnswerXP = async (userId, sessionId, questionId) => {
  return await awardXP(userId, XP_RULES.CORRECT_ANSWER, "correct_answer", "practice_attempt", sessionId, questionId);
};

export const awardSessionCompleteXP = async (userId, sessionId) => {
  return await awardXP(userId, XP_RULES.SESSION_COMPLETE, "session_complete", "practice_session", sessionId);
};

export const awardTestCompleteXP = async (userId, sessionId = null) => {
  return await awardXP(userId, XP_RULES.TEST_COMPLETE, "test_complete", "test_completion", sessionId);
};

export const awardStreakBonusXP = async (userId, streakDays) => {
  const bonus = XP_RULES.STREAK_BONUS * streakDays;
  return await awardXP(userId, bonus, "streak_bonus", "streak_bonus");
};
