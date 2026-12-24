import * as BadgeRepository from "./badge.repository.js";
import { BADGE_DEFINITIONS } from "./badge.constants.js";
import { logger } from "../../shared/logger/logger.js";

export const PERFECT_SESSION_MIN_QUESTIONS = 5;
export const STREAK_BADGE_DAYS = 7;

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

const grantBadge = async (userId, code) => {
  const badge = await BadgeRepository.findBadgeByCode(code);
  if (!badge) return null;

  const existing = await BadgeRepository.findUserBadge(userId, badge.id);
  if (existing) return null;

  try {
    await BadgeRepository.createUserBadge(userId, badge.id);
    return code;
  } catch (error) {
    if (error?.code === "P2002") return null;
    throw error;
  }
};

export const evaluateAchievements = async (userId) => {
  const granted = [];

  try {
    const [solved, testSessions, perfectSession, activityDates] =
      await Promise.all([
        BadgeRepository.countUniqueSolved(userId),
        BadgeRepository.countCompletedSessionsByMode(userId, "TEST"),
        BadgeRepository.findPerfectCompletedSession(
          userId,
          PERFECT_SESSION_MIN_QUESTIONS,
        ),
        BadgeRepository.findActivityDates(userId),
      ]);

    if (solved >= 1) {
      const code = await grantBadge(userId, "FIRST_SOLVE");
      if (code) granted.push(code);
    }
    if (solved >= 10) {
      const code = await grantBadge(userId, "TEN_SOLVES");
      if (code) granted.push(code);
    }
    if (solved >= 100) {
      const code = await grantBadge(userId, "HUNDRED_SOLVES");
      if (code) granted.push(code);
    }
    if (testSessions >= 1) {
      const code = await grantBadge(userId, "FIRST_TEST");
      if (code) granted.push(code);
    }
    if (perfectSession) {
      const code = await grantBadge(userId, "PERFECT_SESSION");
      if (code) granted.push(code);
    }

    const streak = currentStreakFromDates(activityDates);
    // Max streak ever (not just current) for badge eligibility.
    let maxStreak = 0;
    const days = [...new Set(activityDates)].sort();
    let run = days.length ? 1 : 0;
    let max = run;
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
    maxStreak = max;
    if (maxStreak >= STREAK_BADGE_DAYS) {
      const code = await grantBadge(userId, "SEVEN_DAY_STREAK");
      if (code) granted.push(code);
    }

    if (granted.length > 0) {
      logger.info({ userId, granted }, "Badges granted");
    }
  } catch (error) {
    logger.warn({ userId, error: error?.message }, "Badge evaluation failed");
  }

  return granted;
};

export const listBadgesForUser = async (userId) => {
  const [all, earned] = await Promise.all([
    BadgeRepository.findAllBadges(),
    BadgeRepository.findUserBadgesWithDetails(userId),
  ]);

  const earnedByBadgeId = new Map(
    earned.map((e) => [e.badgeId, e.earnedAt]),
  );

  return all.map((b) => ({
    code: b.code,
    name: b.name,
    description: b.description,
    icon: b.icon,
    category: b.category,
    earned: earnedByBadgeId.has(b.id),
    earnedAt: earnedByBadgeId.get(b.id) ?? null,
  }));
};

export const adminListBadges = async () => {
  return BadgeRepository.findAllBadges();
};

export const adminCreateBadge = async (data) => {
  const { code, name, description, icon, category } = data;
  if (!code || !name || !description) {
    throw new Error("code, name and description are required");
  }
  return BadgeRepository.createBadge({ code, name, description, icon, category });
};

export const adminUpdateBadge = async (id, data) => {
  const badge = await BadgeRepository.findBadgeById(id);
  if (!badge) {
    const err = new Error("Badge not found");
    err.statusCode = 404;
    throw err;
  }
  return BadgeRepository.updateBadge(id, data);
};

export const adminDeleteBadge = async (id) => {
  const badge = await BadgeRepository.findBadgeById(id);
  if (!badge) {
    const err = new Error("Badge not found");
    err.statusCode = 404;
    throw err;
  }
  return BadgeRepository.deleteBadge(id);
};

export { BADGE_DEFINITIONS };
