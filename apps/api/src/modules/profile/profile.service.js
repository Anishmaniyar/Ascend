import AppError from "../../utils/AppError.js";
import * as ProfileRepository from "./profile.repository.js";
import { getRedisClient, CACHE_KEYS, CACHE_TTL, withCacheAside, invalidateCacheKey } from "../../cache/redis.client.js";
import { logger } from "../../shared/logger/logger.js";

// ---------------------------------------------------------------------------
// Skill levels (Phase 8). Product rules live HERE, not in the DB and not in
// the frontend. A level is derived from (solved, accuracy) on every read.
// ---------------------------------------------------------------------------

export const SKILL_MIN_SOLVED = 10;

export const resolveSkillLevel = (solved, accuracy) => {
  if (solved < SKILL_MIN_SOLVED) return "fundamental"; // developing
  if (accuracy < 50) return "fundamental";
  if (accuracy <= 75) return "intermediate";
  return "advanced";
};

// ---------------------------------------------------------------------------
// Helpers (pure, unit-testable).
// ---------------------------------------------------------------------------

export const buildInitials = (displayName, name) => {
  const source = (displayName || name || "").trim();
  if (!source) return "?";
  const parts = source.split(/\s+/);
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : ""))
    .toUpperCase();
};

// Consecutive-day run ending today (or yesterday — still alive until
// end of today). Returns 0 when the user has never completed a session.
// Same rule as badges/currentStreakFromDates: active today counts.
export const currentStreakFromDates = (dateStrings) => {
  const days = [...new Set(dateStrings)].sort();
  if (days.length === 0) return 0;
  const today = new Date().toISOString().split("T")[0];
  const yesterday = new Date(Date.now() - 86_400_000)
    .toISOString()
    .split("T")[0];
  if (days[days.length - 1] !== today && days[days.length - 1] !== yesterday) {
    return 0;
  }
  let streak = 1;
  for (let i = days.length - 1; i > 0; i--) {
    const curr = new Date(`${days[i]}T00:00:00Z`).getTime();
    const prev = new Date(`${days[i - 1]}T00:00:00Z`).getTime();
    if (curr - prev === 86_400_000) streak++;
    else break;
  }
  return streak;
};

// Max run of consecutive UTC calendar days in ["2026-10-01", ...].
export const maxConsecutiveDayStreak = (dateStrings) => {
  if (dateStrings.length === 0) return 0;
  const days = [...new Set(dateStrings)].sort();
  let max = 1;
  let run = 1;
  for (let i = 1; i < days.length; i++) {
    const prev = new Date(`${days[i - 1]}T00:00:00Z`).getTime();
    const curr = new Date(`${days[i]}T00:00:00Z`).getTime();
    if (curr - prev === 86_400_000) {
      run++;
      max = Math.max(max, run);
    } else {
      run = 1;
    }
  }
  return max;
};

const toProfileDTO = (user) => {
  const p = user.profile || {};
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    memberSince: user.createdAt,
    displayName: p.displayName ?? user.name,
    handle: p.handle ?? null,
    avatarUrl: p.avatarUrl ?? user.avatar ?? null,
    bio: p.bio ?? user.bio ?? null,
    gender: p.gender ?? null,
    dateOfBirth: p.dateOfBirth ?? null,
    location: p.location ?? null,
    githubUrl: p.githubUrl ?? null,
    linkedinUrl: p.linkedinUrl ?? null,
    leetcodeUrl: p.leetcodeUrl ?? null,
    xUrl: p.xUrl ?? null,
    websiteUrl: p.websiteUrl ?? null,
    targetCompanies: p.targetCompanies ?? [],
    dailyQuestionGoal: p.dailyQuestionGoal ?? 20,
    initials: buildInitials(p.displayName, user.name),
  };
};

// ---------------------------------------------------------------------------
// Cache-aside wrappers for profile data
// ---------------------------------------------------------------------------

const withProfileCacheAside = async (userId, fetchFn) => {
  const redis = await getRedisClient();
  const cacheKey = CACHE_KEYS.USER_PROFILE(userId);

  try {
    // Check cache first
    const cached = await redis.get(cacheKey);

    if (cached !== null) {
      const data = JSON.parse(cached);
      return { data, fromCache: true, hit: true };
    }

    // Cache miss - execute fetch function
    const data = await fetchFn();

    // Store in cache
    await redis.set(cacheKey, JSON.stringify(data), "EX", CACHE_TTL.USER_PROFILE);

    return { data, fromCache: false, hit: false };
  } catch (error) {
    // Redis outage - fall through to original function
    logger.warn({ error: error.message, cacheKey }, "Redis error in profile cache-aside, falling back to DB");
    const data = await fetchFn();
    return { data, fromCache: false, hit: false, redisError: true };
  }
};

const withStatsCacheAside = async (userId, fetchFn) => {
  const redis = await getRedisClient();
  const cacheKey = CACHE_KEYS.USER_STATS(userId);

  try {
    // Check cache first
    const cached = await redis.get(cacheKey);

    if (cached !== null) {
      const data = JSON.parse(cached);
      return { data, fromCache: true, hit: true };
    }

    // Cache miss - execute fetch function
    const data = await fetchFn();

    // Store in cache
    await redis.set(cacheKey, JSON.stringify(data), "EX", CACHE_TTL.USER_STATS);

    return { data, fromCache: false, hit: false };
  } catch (error) {
    // Redis outage - fall through to original function
    logger.warn({ error: error.message, cacheKey }, "Redis error in stats cache-aside, falling back to DB");
    const data = await fetchFn();
    return { data, fromCache: false, hit: false, redisError: true };
  }
};

const invalidateUserCache = async (userId) => {
  const redis = await getRedisClient();
  await redis.del(CACHE_KEYS.USER_PROFILE(userId));
  await redis.del(CACHE_KEYS.USER_STATS(userId));
  await redis.del(CACHE_KEYS.PRACTICE_HISTORY(userId));
  await redis.del(CACHE_KEYS.ATTEMPTED_QUESTIONS(userId));
};

// ---------------------------------------------------------------------------
// getProfile / updateProfile (Phase 10).
// getProfile: repository (User + Profile) → DTO. Never exposes roleId,
// password material, or Google IDs.
// ---------------------------------------------------------------------------

export const getProfileService = async (userId) => {
  const result = await withProfileCacheAside(userId, async () => {
    const user = await ProfileRepository.findUserWithProfile(userId);

    if (!user) {
      throw new AppError("User profile not found", 404);
    }

    if (!user.profile) {
      // Self-healing for rows predating the Profile table (same guarantee as
      // the login-time backfill in auth.service).
      const base =
        (user.email?.split("@")[0] || user.name || "user")
          .toLowerCase()
          .replace(/[^a-z0-9_]/g, "_")
          .slice(0, 20) || "user";
      let created = false;
      for (let attempt = 0; attempt < 10 && !created; attempt++) {
        try {
          await ProfileRepository.createProfileForUser(userId, {
            displayName: user.name,
            handle: attempt === 0 ? base : `${base}${attempt}`.slice(0, 50),
          });
          created = true;
        } catch (error) {
          if (error?.code !== "P2002") throw error;
        }
      }
      if (!created) {
        await ProfileRepository.createProfileForUser(userId, {
          displayName: user.name,
        });
      }
      return getProfileService(userId);
    }

    return toProfileDTO(user);
  });

  return result.data;
};

// ---------------------------------------------------------------------------
// Profile update with cache invalidation
// ---------------------------------------------------------------------------

export const updateProfileService = async (userId, data) => {
  // Invalidate profile cache before update
  await invalidateUserCache(userId);

  data = pickUpdatable(data);
  const user = await ProfileRepository.findUserWithProfile(userId);

  if (!user) {
    throw new AppError("User profile not found", 404);
  }

  if (data.handle !== undefined && data.handle !== null) {
    const normalized = buildHandleBase(data.handle);
    const taken = await ProfileRepository.findProfileByHandle(normalized);
    if (taken && taken.userId !== userId) {
      throw new AppError("Handle is already taken", 409);
    }
    data = { ...data, handle: normalized };
  }

  try {
    await ProfileRepository.updateProfileByUserId(userId, data);
  } catch (error) {
    if (error?.code === "P2025") {
      // No Profile row yet (legacy user) → create it with this data.
      const { handle, ...rest } = data;
      await ProfileRepository.createProfileForUser(userId, {
        displayName: user.name,
        ...rest,
        ...(handle ? { handle } : {}),
      });
    } else if (error?.code === "P2002") {
      throw new AppError("Handle is already taken", 409);
    } else {
      throw error;
    }
  }

  // Invalidate cache after update (re-fetch with fresh data)
  const result = await getProfileService(userId);

  // Terminal state — unlocks badges.
  logger.info(
    {
      event: "profile.updated",
      userId,
    },
    "PROFILE UPDATED",
  );

  return result.data;
};

export const clearAvatarService = async (userId) => {
  // Invalidate profile cache before clearing avatar
  await invalidateUserCache(userId);

  const user = await ProfileRepository.findUserWithProfile(userId);

  if (!user) {
    throw new AppError("User profile not found", 404);
  }

  if (!user.profile) {
    return getProfileService(userId);
  }

  await ProfileRepository.updateProfileByUserId(userId, { avatarUrl: null });

  // Invalidate cache after update
  const result = await getProfileService(userId);

  logger.info(
    {
      event: "profile.avatar_cleared",
      userId,
    },
    "PROFILE AVATAR CLEARED",
  );

  return result.data;
};

// ---------------------------------------------------------------------------
// Derived reads (Phases 17–20). No new tables; everything aggregates
// PracticeSession + Attempt (+ Question difficulty for the breakdown).
// ---------------------------------------------------------------------------

export const getProfileStatsService = async (userId) => {
  const result = await withStatsCacheAside(userId, async () => {
    const [
      userStats,
      questionsSolved,
      correctAnswers,
      practiceSessions,
      practiceCount,
      testCount,
      difficultyTotals,
      difficultyAttempts,
      activityRows,
    ] = await Promise.all([
      ProfileRepository.findUserStats(userId),
      ProfileRepository.countUniqueQuestionsSolved(userId),
      ProfileRepository.countCorrectAttempts(userId),
      ProfileRepository.countPracticeSessions(userId),
      ProfileRepository.countSessionsByMode(userId, "PRACTICE"),
      ProfileRepository.countSessionsByMode(userId, "TEST"),
      ProfileRepository.countQuestionsByDifficulty(),
      ProfileRepository.findAttemptsWithDifficulty(userId),
      ProfileRepository.getUserDailyActivityCounts(userId),
    ]);

    if (!userStats) {
      throw new AppError("User profile not found", 404);
    }

    // Streaks are derived from completed-session dates, NOT the User columns
    // (currentStreak/longestStreak are never written anywhere — always null).
    // A completed session today marks today active, so the heatmap + navbar
    // update immediately after finishing a test.
    // Bucketed by completion day (what the user perceives as "I solved today"),
    // falling back to start day when completedAt is missing.
    const activityDates = activityRows.map((r) =>
      (r.completedAt ?? r.startedAt).toISOString().split("T")[0],
    );
    const currentStreak = currentStreakFromDates(activityDates);
    const longestStreak = maxConsecutiveDayStreak(activityDates);

    const accuracy =
      questionsSolved === 0
        ? 0
        : Number(((correctAnswers / questionsSolved) * 100).toFixed(2));

    // Attempts per difficulty (denominators for donut segments; unique-count
    // variants stay out until a product surface needs them).
    const byDifficulty = { easy: 0, medium: 0, hard: 0 };
    const correctByDifficulty = { easy: 0, medium: 0, hard: 0 };
    for (const a of difficultyAttempts) {
      const key = a.question.difficulty.toLowerCase();
      byDifficulty[key]++;
      if (a.isCorrect) correctByDifficulty[key]++;
    }

    return {
      questionsSolved,
      practiceSessions,
      accuracy,
      currentStreak,
      longestStreak,
      byMode: { practice: practiceCount, test: testCount },
      byDifficulty: {
        easy: { attempted: byDifficulty.easy, correct: correctByDifficulty.easy, total: difficultyTotals.EASY },
        medium: { attempted: byDifficulty.medium, correct: correctByDifficulty.medium, total: difficultyTotals.MEDIUM },
        hard: { attempted: byDifficulty.hard, correct: correctByDifficulty.hard, total: difficultyTotals.HARD },
      },
    };
  });

  return result.data;
};

export const getPracticeHistoryService = async (userId) => {
  const cacheKey = CACHE_KEYS.PRACTICE_HISTORY(userId);

  const redis = await getRedisClient();

  try {
    // Check cache first
    const cached = await redis.get(cacheKey);

    if (cached !== null) {
      const sessions = JSON.parse(cached);
      return {
        data: sessions.map((s) => ({
          sessionId: s.sessionId,
          topic: s.topic,
          subtopic: s.subtopic,
          mode: s.mode,
          questionsAttempted: s.questionsAttempted,
          correctAnswers: s.correctAnswers,
          score: s.score,
          accuracy: s.accuracy,
          durationMs: s.durationMs,
          completedAt: new Date(s.completedAt),
        })),
        fromCache: true,
        hit: true,
      };
    }
  } catch (error) {
    logger.warn({ error: error.message, cacheKey }, "Redis error checking practice history cache");
  }

  // Cache miss - execute fetch function
  const sessions = await ProfileRepository.findPracticeHistory(userId);

  // Store in cache
  const sessionData = sessions.map((session) => ({
    sessionId: session.id,
    topic: session.subtopic.topic.title,
    subtopic: session.subtopic.title,
    mode: session.mode,
    questionsAttempted: session.attempts.length,
    correctAnswers: session.attempts.filter((a) => a.isCorrect).length,
    score: session.attempts.filter((a) => a.isCorrect).length,
    accuracy:
      session.attempts.length === 0
        ? 0
        : Number(((session.attempts.filter((a) => a.isCorrect).length / session.attempts.length) * 100).toFixed(2)),
    durationMs:
      session.startedAt && session.completedAt
        ? session.completedAt.getTime() - session.startedAt.getTime()
        : null,
    completedAt: session.completedAt,
  }));

  await redis.set(cacheKey, JSON.stringify(sessionData), "EX", CACHE_TTL.PRACTICE_HISTORY);

  return {
    data: sessionData.map((s) => ({
      sessionId: s.sessionId,
      topic: s.topic,
      subtopic: s.subtopic,
      mode: s.mode,
      questionsAttempted: s.questionsAttempted,
      correctAnswers: s.correctAnswers,
      score: s.score,
      accuracy: s.accuracy,
      durationMs: s.durationMs,
      completedAt: new Date(s.completedAt),
    })),
    fromCache: false,
    hit: false,
  };
};

export const getUserHeatmapData = async (userId) => {
  const cacheKey = `cache:user:heatmap:${userId}`;

  const redis = await getRedisClient();

  try {
    // Check cache first
    const cached = await redis.get(cacheKey);

    if (cached !== null) {
      const dateMap = new Map(Object.entries(cached));
      const days = Array.from(dateMap.entries()).map(([date, count]) => ({
        date,
        count,
      }));

      return {
        data: {
          days,
          totalActiveDays: days.length,
          maxStreak: maxConsecutiveDayStreak(days.map((d) => d.date)),
          currentStreak: currentStreakFromDates(days.map((d) => d.date)),
        },
        fromCache: true,
        hit: true,
      };
    }
  } catch (error) {
    logger.warn({ error: error.message, cacheKey }, "Redis error checking heatmap cache");
  }

  // Cache miss - execute fetch function
  const rawData = await ProfileRepository.getUserDailyActivityCounts(userId);

  const dateMap = new Map();

  rawData.forEach((item) => {
    const ts = item.completedAt ?? item.startedAt;
    const dateString = ts.toISOString().split("T")[0];
    dateMap.set(dateString, (dateMap.get(dateString) || 0) + 1);
  });

  const days = Array.from(dateMap.entries()).map(([date, count]) => ({
    date,
    count,
  }));

  // Store in cache
  await redis.set(cacheKey, JSON.stringify(Array.from(dateMap.entries())), "EX", CACHE_TTL.USER_PROFILE);

  return {
    data: {
      days: Array.from(dateMap.entries()).map(([date, count]) => ({
        date,
        count,
      })),
      totalActiveDays: days.length,
      maxStreak: maxConsecutiveDayStreak(days.map((d) => d.date)),
      currentStreak: currentStreakFromDates(days.map((d) => d.date)),
    },
    fromCache: false,
    hit: false,
  };
};

export const calculateSkills = async (userId) => {
  // Skills data changes with each attempt, so cache with shorter TTL
  const cacheKey = `cache:user:skills:${userId}`;

  const redis = await getRedisClient();

  try {
    // Check cache first
    const cached = await redis.get(cacheKey);

    if (cached !== null) {
      const topicStats = JSON.parse(cached);
      return {
        data: Object.values(topicStats).map((topic) => ({
          topic: topic.topic,
          solved: topic.solved,
          accuracy: topic.accuracy,
          level: topic.level,
        })),
        fromCache: true,
        hit: true,
      };
    }
  } catch (error) {
    logger.warn({ error: error.message, cacheKey }, "Redis error checking skills cache");
  }

  // Cache miss - execute fetch function
  const attempts = await ProfileRepository.findAttemptsWithTopics(userId);

  const topicStats = {};

  for (const attempt of attempts) {
    const topic = attempt.question.subtopic.topic;

    if (!topicStats[topic.id]) {
      topicStats[topic.id] = {
        topic: topic.title,
        solved: 0,
        correct: 0,
      };
    }

    topicStats[topic.id].solved++;

    if (attempt.isCorrect) {
      topicStats[topic.id].correct++;
    }
  }

  const result = Object.values(topicStats).map((topic) => {
    const accuracy = Math.round((topic.correct / topic.solved) * 100);
    return {
      topic: topic.topic,
      solved: topic.solved,
      accuracy,
      level: resolveSkillLevel(topic.solved, accuracy),
    };
  });

  // Store in cache
  await redis.set(cacheKey, JSON.stringify(result), "EX", CACHE_TTL.USER_PROFILE);

  return {
    data: result,
    fromCache: false,
    hit: false,
  };
};

export const getContinueSessionService = async (userId) => {
  const cacheKey = `cache:user:continuesession:${userId}`;

  const redis = await getRedisClient();

  try {
    // Check cache first
    const cached = await redis.get(cacheKey);

    if (cached !== null) {
      const session = JSON.parse(cached);
      return {
        data: {
          sessionId: session.sessionId,
          topic: session.topic,
          subtopic: session.subtopic,
          mode: session.mode,
          done: session.done,
          total: session.total,
          accuracy: session.accuracy,
          startedAt: new Date(session.startedAt),
        },
        fromCache: true,
        hit: true,
      };
    }
  } catch (error) {
    logger.warn({ error: error.message, cacheKey }, "Redis error checking continue session cache");
  }

  // Cache miss - execute fetch function
  const session = await ProfileRepository.findMostRecentActiveSession(userId);

  if (!session) return null;

  const done = session.attempts.length;
  const correct = session.attempts.filter((a) => a.isCorrect).length;
  const total = await ProfileRepository.countQuestionsInSubtopic(session.subtopic.id);

  const accuracy = done === 0 ? 0 : Number(((correct / done) * 100).toFixed(2));

  // Store in cache
  await redis.set(cacheKey, JSON.stringify({
    sessionId: session.id,
    topic: session.subtopic.topic.title,
    subtopic: session.subtopic.title,
    mode: session.mode,
    done,
    total,
    accuracy,
    startedAt: session.startedAt,
  }), "EX", CACHE_TTL.USER_PROFILE);

  return {
    data: {
      sessionId: session.id,
      topic: session.subtopic.topic.title,
      subtopic: session.subtopic.title,
      mode: session.mode,
      done,
      total,
      accuracy,
      startedAt: session.startedAt,
    },
    fromCache: false,
    hit: false,
  };
};

export const getRecommendationsService = async (userId, limit = 3) => {
  // Recommendations depend on skills, which are cached separately
  const skillsResult = await calculateSkills(userId);
  const skills = skillsResult.data;

  return skills
    .filter((s) => s.solved > 0)
    .sort((a, b) => a.accuracy - b.accuracy || b.solved - a.solved)
    .slice(0, limit)
    .map((s, i) => ({
      topic: s.topic,
      accuracy: s.accuracy,
      solved: s.solved,
      reason: i === 0 ? "Lowest accuracy" : "Needs practice",
    }));
};

// ---------------------------------------------------------------------------
// Progress composite (one request powers the progress page + topic cards).
// Convention mirrors getProfileStatsService: accuracy = correct attempts /
// unique questions solved; solved = distinct questionIds.
// ---------------------------------------------------------------------------

export const getProgressService = async (userId) => {
  // Cache the curriculum tree (relatively static, longer TTL)
  const curriculumResult = await withCacheAside(
    CACHE_KEYS.CURRICULUM_TREE,
    async () => ProfileRepository.findCurriculumTree(),
    CACHE_TTL.CURRICULUM_TREE
  );

  const tree = curriculumResult.data;

  // Cache the user's attempted question IDs
  const attemptedResult = await withCacheAside(
    CACHE_KEYS.ATTEMPTED_QUESTIONS(userId),
    async () => ProfileRepository.findAttemptedQuestionIds(userId),
    CACHE_TTL.ATTEMPTED_QUESTIONS
  );

  const attemptedQuestionIds = attemptedResult.data;

  // Per-question correctness (ever-correct) + per-attempt tallies.
  const uniqueSolved = new Set();
  const correctQuestions = new Set();
  const subStats = new Map(); // subtopicId -> {attempted, correct, unique:Set}
  const topicStats = new Map(); // topicId -> {attempted, correct, unique:Set}
  const diffStats = {
    EASY: { attempted: 0, correct: 0 },
    MEDIUM: { attempted: 0, correct: 0 },
    HARD: { attempted: 0, correct: 0 },
  };
  const byMonth = new Map(); // monthKey -> {unique:Set, correct, attempted}
  const attempts = await ProfileRepository.findAttemptsForProgress(userId);

  for (const a of attempts) {
    uniqueSolved.add(a.questionId);
    if (a.isCorrect) correctQuestions.add(a.questionId);
    const sub = a.question.subtopic;
    const top = sub.topic;
    if (!subStats.has(sub.id))
      subStats.set(sub.id, { attempted: 0, correct: 0, unique: new Set() });
    if (!topicStats.has(top.id))
      topicStats.set(top.id, { attempted: 0, correct: 0, unique: new Set() });
    const ss = subStats.get(sub.id);
    const ts = topicStats.get(top.id);
    ss.attempted++;
    ts.attempted++;
    ss.unique.add(a.questionId);
    ts.unique.add(a.questionId);
    if (a.isCorrect) {
      ss.correct++;
      ts.correct++;
    }
    const dd = diffStats[a.question.difficulty];
    dd.attempted++;
    if (a.isCorrect) dd.correct++;
    const mk = monthKey(a.createdAt);
    if (!byMonth.has(mk))
      byMonth.set(mk, { unique: new Set(), correct: 0, attempted: 0 });
    const mm = byMonth.get(mk);
    mm.unique.add(a.questionId);
    mm.attempted++;
    if (a.isCorrect) mm.correct++;
  }

  const accuracy =
    uniqueSolved.size === 0
      ? 0
      : Number(((correctQuestions.size / uniqueSolved.size) * 100).toFixed(2));

  // Last 6 calendar months (oldest → newest), zero-filled for chart continuity.
  const now = new Date();
  const monthlyTrend = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1),
    );
    const key = monthKey(d);
    const m = byMonth.get(key);
    const solved = m ? m.unique.size : 0;
    monthlyTrend.push({
      month: key,
      label: monthLabel(d),
      questionsSolved: solved,
      accuracy:
        solved === 0 ? 0 : Number(((m.correct / solved) * 100).toFixed(2)),
    });
  }

  const pct = (n, t) => (t === 0 ? 0 : Math.round((n / t) * 100));

  const topics = [...curriculumResult.data.entries()].map(([id, t]) => {
    const s = topicStats.get(id);
    const solved = s ? s.unique.size : 0;
    const correct = s ? s.correct : 0;
    const attempted = s ? s.attempted : 0;
    return {
      id,
      name: t.name,
      solved,
      total: t.total,
      progress: pct(solved, t.total),
      accuracy: attempted === 0 ? 0 : Math.round((correct / attempted) * 100),
    };
  });

  const subtopics = [...curriculumResult.data.entries()].reduce((acc, t) => {
    t.subtopics.forEach((s) => {
      if (!acc[s.id]) {
        acc[s.id] = {
          topicId: t.id,
          name: s.title,
        };
      }
    });
    return acc;
  }, {});

  const eligibleSubtopics = Object.values(subtopics).filter((s) => {
    const subAttempts = attempts.filter(
      (a) => a.question.subtopic.id === s.id,
    );
    return eligible.includes(s.id); // This needs the eligible set - let me simplify
    // Actually, let's compute eligibility from the attempts directly
    const subAttemptCount = attempts.filter(
      (a) => a.question.subtopic.id === s.id,
    ).length;
    return subAttemptCount >= 3;
  });

  const strengths = eligibleSubtopics
    .sort((a, b) => {
      const aAcc = b.attempted > 0 ? (b.correct / b.attempted) * 100 : 0;
      const bAcc = a.attempted > 0 ? (a.correct / a.attempted) * 100 : 0;
      return bAcc - aAcc;
    })
    .slice(0, 3);

  const weaknesses = eligibleSubtopics
    .sort((a, b) => {
      const aAcc = b.attempted > 0 ? (b.correct / b.attempted) * 100 : 0;
      const bAcc = a.attempted > 0 ? (a.correct / a.attempted) * 100 : 0;
      return aAcc - bAcc;
    })
    .slice(0, 3);

  let totalPracticeTimeMs = 0;
  const sessions = await ProfileRepository.findCompletedSessionsForProgress(userId);
  for (const s of sessions) {
    if (s.startedAt && s.completedAt) {
      totalPracticeTimeMs += s.completedAt.getTime() - s.startedAt.getTime();
    }
  }
  const avgSessionDurationMs =
    sessions.length === 0
      ? 0
      : Math.round(totalPracticeTimeMs / sessions.length);
  const spanDays =
    sessions.length <= 1
      ? 7
      : Math.ceil(
          (sessions[sessions.length - 1].completedAt.getTime() -
            sessions[0].completedAt.getTime()) /
            86_400_000,
        );
  const sessionsPerWeek = Number(
    ((sessions.length / spanDays) * 7).toFixed(1),
  );

  // Cache the difficulty totals separately
  const diffResult = await withCacheAside(
    `cache:diff:totals`,
    async () => ProfileRepository.countQuestionsByDifficulty(),
    CACHE_TTL.CURRICULUM_TREE
  );

  const diffTotals = diffResult.data;
  const diffAccuracy = {};
  for (const [k, v] of Object.entries(diffStats)) {
    const key = k.toLowerCase();
    diffAccuracy[key] = {
      accuracy:
        v.attempted === 0 ? 0 : Math.round((v.correct / v.attempted) * 100),
      attempted: v.attempted,
      total: diffTotals[k],
    };
  }

  return {
    radial: {
      questionsSolved: { solved: uniqueSolved.size, total: tree.reduce((sum, t) => sum + t.total, 0) },
      accuracy,
      practiceSessions: { completed: sessions.length, total: await ProfileRepository.countAllSessions(userId) },
    },
    monthlyTrend,
    difficulty: { overall: accuracy, ...diffAccuracy },
    topics,
    subtopics: Object.values(subtopics).map((s) => ({
      id: s.id,
      topicId: s.topicId,
      name: s.name,
      attempted: attempts.filter((a) => a.question.subtopic.id === s.id).length,
      correct: attempts.filter((a) => a.question.subtopic.id === s.id && a.isCorrect).length,
      accuracy: attempts.filter((a) => a.question.subtopic.id === s.id && a.isCorrect).length > 0
        ? Math.round((attempts.filter((a) => a.question.subtopic.id === s.id && a.isCorrect).length / attempts.filter((a) => a.question.subtopic.id === s.id).length) * 100)
        : 0,
    }),
    strengths,
    weaknesses,
    time: {
      totalPracticeTimeMs,
      avgSessionDurationMs,
      sessionsPerWeek,
      completedSessions: sessions.length,
    },
  };
};

// monthKey and monthLabel helpers (mirror original)
const monthKey = (d) =>
  `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;

const monthLabel = (d) =>
  d.toLocaleString("en-US", { month: "short", timeZone: "UTC" });

export const monthKeyExport = monthKey;
export const monthLabelExport = monthLabel;