import prisma from "../../db.js";
import * as LeaderboardRepository from "./leaderboard.repository.js";
import { createClient as createRedis } from "redis";
import { logger } from "../../shared/logger/logger.js";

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

// XP award rules
const XP_RULES = {
  CORRECT_ANSWER: 10,
  SESSION_COMPLETE: 50,
  TEST_COMPLETE: 100,
  FIRST_BLOOD: 200, // First to solve a question
  STREAK_BONUS: 5, // Per day in streak
};

// Award XP to a user with idempotency (prevents duplicate awards)
export const awardXP = async (userId, delta, reason, source, sessionId = null, questionId = null) => {
  const redis = await getRedis();
  const lockKey = `xp-award-lock:${userId}`;
  const lockId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;

  // Try to acquire lock with TTL of 30 seconds
  const acquired = await redis.set(lockKey, lockId, "PX", 30000, "NX");

  if (!acquired) {
    logger.warn({ userId, lockKey }, "XP award lock already held, skipping");
    return { alreadyAwarded: true, xp: null };
  }

  try {
    // Check for duplicate award in XP ledger
    const existingLedgerEntry = await prisma.xPLedger.findFirst({
      where: {
        userId,
        reason,
        source,
        sessionId,
        questionId,
      },
    });

    if (existingLedgerEntry) {
      logger.info({ userId, existingLedgerEntryId: existingLedgerEntry.id }, "XP already awarded for this combination, skipping");
      return { alreadyAwarded: true, xp: existingLedgerEntry.delta };
    }

    // Award XP to user
    await prisma.user.update({
      where: { id: userId },
      data: {
        xp: { increment: delta },
        totalXpEarned: { increment: delta },
        xpLastAwardedAt: new Date(),
      },
    });

    // Record in XP ledger
    await prisma.xPLedger.create({
      data: {
        userId,
        delta,
        reason,
        source,
        sessionId,
        questionId,
      },
    });

    // Update Redis leaderboard sorted sets
    const r = await getRedis();
    
    // Global leaderboard
    await r.zIncrBy("leaderboard:global", delta, userId);
    
    // Weekly leaderboard (key expires in 7 days)
    const weeklyKey = `leaderboard:weekly:${formatWeekKey()}`;
    await r.zIncrBy(weeklyKey, delta, userId);
    await r.expire(weeklyKey, 7 * 24 * 60 * 60);
    
    // Monthly leaderboard
    const monthlyKey = `leaderboard:monthly:${formatMonthKey()}`;
    await r.zIncrBy(monthlyKey, delta, userId);
    await r.expire(monthlyKey, 30 * 24 * 60 * 60);

    // Create leaderboard snapshot after XP award
    await createLeaderboardSnapshot(period.global);

    logger.info({ userId, delta, reason, source }, "XP awarded and leaderboard updated");

    return { alreadyAwarded: false, xp: delta };
  } finally {
    // Release lock
    const currentLock = await redis.get(lockKey);
    if (currentLock === lockId) {
      await redis.del(lockKey);
    }
  }
};

// ... rest of the file

// Get current user's rank on a specific leaderboard
export const getLeaderboardService = async (userId, period = "alltime", sort = "score") => {
  const repoPeriod = period === "alltime" ? "all" : period;
  const rows = await LeaderboardRepository.aggregateForLeaderboard(
    repoPeriod === "all" ? null : repoPeriod,
  );

  // Sort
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
};

export const getUserRank = async (userId, period = "global") => {
  const r = await getRedis();

  let key;
  if (period === "weekly") {
    key = `leaderboard:weekly:${formatWeekKey()}`;
  } else if (period === "monthly") {
    key = `leaderboard:monthly:${formatMonthKey()}`;
  } else {
    key = "leaderboard:global";
  }

  // Get the user's score (number of members with higher score + 1)
  const rank = await r.zRevRank(key, userId);
  
  // Also get the total number of users on the leaderboard
  const total = await r.zCard(key);

  return {
    rank: rank === null ? null : (total - rank) + 1, // Convert 0-based index to 1-based rank
    totalUsers: total,
    // Get the user's XP/score
    userScore: rank !== null ? await r.zScore(key, userId) : null,
  };
};

// Get top N users for a specific period
export const getTopUsers = async (period = "global", limit = 50) => {
  const r = await getRedis();

  let key;
  if (period === "weekly") {
    key = `leaderboard:weekly:${formatWeekKey()}`;
  } else if (period === "monthly") {
    key = `leaderboard:monthly:${formatMonthKey()}`;
  } else {
    key = "leaderboard:global";
  }

  const scores = await r.zRevRange(key, 0, limit - 1, { withScores: true });

  const entries = scores.map(([userId, score], i) => ({
    rank: i + 1,
    userId,
    score,
  }));

  return entries;
};

// Rebuild Redis leaderboards from PostgreSQL
export const rebuildLeaderboards = async () => {
  const r = await getRedis();

  // Clear existing leaderboards
  await r.del("leaderboard:global");
  await r.del("leaderboard:weekly:*");
  await r.del("leaderboard:monthly:*");

  // Build global leaderboard from XP
  const users = await prisma.user.findMany({
    select: {
      id: true,
      xp: true,
      totalXpEarned: true,
      name: true,
    },
    orderBy: { xp: "desc" },
  });

  for (const user of users) {
    await r.zAdd("leaderboard:global", { score: user.xp, value: user.id });
  }

  // Build weekly and monthly leaderboards from recent activity
  // Get completed sessions in the last 7/30 days
  const weekStart = new Date();
  weekStart.setDate(weekStart.getDate() - 7);
  
  const monthStart = new Date();
  monthStart.setMonth(monthStart.getMonth() - 1);

  // Get XP from completed sessions
  const weeklyXP = await prisma.$executeRaw`
    SELECT userId, SUM(xp) as total_xp
    FROM "xPLedger"
    WHERE "createdAt" >= ${weekStart} AND reason = 'session_complete'
    GROUP BY userId
  `;

  const monthlyXP = await prisma.$executeRaw`
    SELECT userId, SUM(xp) as total_xp
    FROM "xPLedger"
    WHERE "createdAt" >= ${monthStart} AND reason = 'session_complete'
    GROUP BY userId
  `;

  if (weeklyXP && weeklyXP.length > 0) {
    for (const row of weeklyXP) {
      await r.zAdd(`leaderboard:weekly:${formatWeekKey()}`, { score: row.total_xp, value: row.userId });
    }
  }

  if (monthlyXP && monthlyXP.length > 0) {
    for (const row of monthlyXP) {
      await r.zAdd(`leaderboard:monthly:${formatMonthKey()}`, { score: row.total_xp, value: row.userId });
    }
  }

  logger.info("Leaderboards rebuilt from PostgreSQL");
};

// Format week key (YYYY-WW)
const formatWeekKey = () => {
  const now = new Date();
  const year = now.getUTCFullYear();
  const week = `W${String(now.getUTCWeek() || 1).padStart(2, "0")}`;
  return `${year}-${week}`;
};

// Format month key (YYYY-MM)
const formatMonthKey = () => {
  const now = new Date();
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
};

// Award XP for a correct answer
export const awardCorrectAnswerXP = async (userId, sessionId, questionId) => {
  return await awardXP(userId, XP_RULES.CORRECT_ANSWER, "correct_answer", "practice_attempt", sessionId, questionId);
};

// Award XP for session completion
export const awardSessionCompleteXP = async (userId, sessionId) => {
  return await awardXP(userId, XP_RULES.SESSION_COMPLETE, "session_complete", "practice_session", sessionId);
};

// Award XP for test completion
export const awardTestCompleteXP = async (userId, sessionId = null) => {
  return await awardXP(userId, XP_RULES.TEST_COMPLETE, "test_complete", "test_completion", sessionId);
};

// Award streak bonus XP
export const awardStreakBonusXP = async (userId, streakDays) => {
  const bonus = XP_RULES.STREAK_BONUS * streakDays;
  return await awardXP(userId, bonus, "streak_bonus", "streak_bonus");
};

// Create a leaderboard snapshot for periodic recording
const createLeaderboardSnapshot = async (period) => {
  const r = await getRedis();
  
  let key;
  let snapshotKey;
  
  if (period === "weekly") {
    key = `leaderboard:weekly:${formatWeekKey()}`;
    snapshotKey = `weekly-${formatWeekKey()}`;
  } else if (period === "monthly") {
    key = `leaderboard:monthly:${formatMonthKey()}`;
    snapshotKey = `monthly-${formatMonthKey()}`;
  } else {
    key = "leaderboard:global";
    snapshotKey = `alltime-${new Date().getUTCFullYear()}`;
  }
  
  const userCount = await r.zCard(key);
  const scoreDelta = await r.zIncrBy(key, 0, ""); // don't actually increment, just check
  
  // Actually, get the total score change by checking the difference
  // For simplicity, snapshot the current state: top user score and count
  const topUserScore = await r.zRevRange(key, 0, 0, { withScores: true });
  const topScore = topUserScore ? topUserScore[0][1] : 0;
  
  await prisma.lEADERBOARDSNAPSHOT.create({
    data: {
      period,
      snapshotKey,
      scoreDelta: topScore, // simplified: store top user score as delta proxy
      userCount,
    },
  });
};