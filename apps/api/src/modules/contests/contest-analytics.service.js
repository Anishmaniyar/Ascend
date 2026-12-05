import * as ContestAnalyticsRepository from "./contest-analytics.repository.js";
import { logger } from "../../shared/logger/logger.js";
import { getRedisClient } from "../../cache/redis.client.js";
import { v4 as uuidv4 } from "uuid";

// In-memory aggregation cache (in production, use Redis or a dedicated analytics DB)
const analyticsCache = {
  attemptsByTopic: new Map(),
  attemptsBySubtopic: new Map(),
  dailyHeatmap: new Map(),
  topicTrends: new Map(),
  userProgress: new Map(),
};

// Refresh analytics cache entry
const CACHE_TTL = 300; // 5 minutes

export const refreshAttemptStatsByTopic = async (topicId) => {
  const stats = await ContestAnalyticsRepository.getAttemptStatsByTopic(topicId);
  analyticsCache.attemptsByTopic.set(topicId, stats);
  logger.info({ topicId, count: stats.length }, "Refreshed attempt stats by topic");
  return stats;
};

export const refreshAttemptStatsBySubtopic = async (subtopicId) => {
  const stats = await ContestAnalyticsRepository.getAttemptStatsBySubtopic(subtopicId);
  analyticsCache.attemptsBySubtopic.set(subtopicId, stats);
  logger.info({ subtopicId, count: stats.length }, "Refreshed attempt stats by subtopic");
  return stats;
};

export const refreshDailyActivityHeatmap = async (days = 30) => {
  const heatmap = await ContestAnalyticsRepository.getDailyActivityHeatmap(days);
  analyticsCache.dailyHeatmap.set(days, heatmap);
  logger.info({ days, count: heatmap.length }, "Refreshed daily activity heatmap");
  return heatmap;
};

export const refreshTopicPerformanceTrend = async (topicId, months = 3) => {
  const trend = await ContestAnalyticsRepository.getTopicPerformanceTrend(topicId, months);
  analyticsCache.topicTrends.set(`${topicId}-${months}`, trend);
  logger.info({ topicId, months, count: trend.length }, "Refreshed topic performance trend");
  return trend;
};

export const refreshUserProgressTrend = async (userId, months = 3) => {
  const progress = await ContestAnalyticsRepository.getUserProgressTrend(userId, months);
  analyticsCache.userProgress.set(`${userId}-${months}`, progress);
  logger.info({ userId, months, count: progress.length }, "Refreshed user progress trend");
  return progress;
};

export const getAttemptStatsByTopic = async (topicId, forceRefresh = false) => {
  if (!forceRefresh && analyticsCache.attemptsByTopic.has(topicId)) {
    return analyticsCache.attemptsByTopic.get(topicId);
  }
  return await ContestAnalyticsRepository.getAttemptStatsByTopic(topicId);
};

export const getAttemptStatsBySubtopic = async (subtopicId, forceRefresh = false) => {
  if (!forceRefresh && analyticsCache.attemptsBySubtopic.has(subtopicId)) {
    return analyticsCache.attemptsBySubtopic.get(subtopicId);
  }
  return await ContestAnalyticsRepository.getAttemptStatsBySubtopic(subtopicId);
};

export const getDailyActivityHeatmap = async (days = 30, forceRefresh = false) => {
  if (!forceRefresh && analyticsCache.dailyHeatmap.has(days)) {
    return analyticsCache.dailyHeatmap.get(days);
  }
  return await ContestAnalyticsRepository.getDailyActivityHeatmap(days);
};

export const getTopicPerformanceTrend = async (topicId, months = 3, forceRefresh = false) => {
  if (!forceRefresh && analyticsCache.topicTrends.has(`${topicId}-${months}`)) {
    return analyticsCache.topicTrends.get(`${topicId}-${months}`);
  }
  return await ContestAnalyticsRepository.getTopicPerformanceTrend(topicId, months);
};

export const getUserProgressTrend = async (userId, months = 3, forceRefresh = false) => {
  if (!forceRefresh && analyticsCache.userProgress.has(`${userId}-${months}`)) {
    return analyticsCache.userProgress.get(`${userId}-${months}`);
  }
  return await ContestAnalyticsRepository.getUserProgressTrend(userId, months);
};

export const getStrongWeakTopics = async (userId) => {
  return await ContestAnalyticsRepository.getStrongWeakTopics(userId);
};

// Background job: aggregate all contest attempts
export const aggregateAllAttempts = async () => {
  logger.info("Starting background aggregation of all contest attempts");

  // Get all distinct topic IDs from subtopics that have questions with attempts
  const topicsWithData = await prisma.$queryRaw`
    SELECT DISTINCT t.id AS topicId
    FROM topics t
    JOIN subtopics s ON t.id = s.topicId
    JOIN questions q ON s.id = q.subtopicId
    JOIN contest_attempts ca ON ca.questionId = q.id
  `;

  // Refresh stats for each topic
  const refreshPromises = topicsWithData.map((row) =>
    refreshAttemptStatsByTopic(row.topicId)
  );

  // Also refresh heatmap and some user trends
  await refreshDailyActivityHeatmap(30);
  logger.info("Background aggregation completed");
};

// Initialize analytics on module load
(async () => {
  try {
    await aggregateAllAttempts();
    logger.info("Initial analytics aggregation completed");
  } catch (error) {
    logger.error({ error: error.message }, "Failed initial analytics aggregation");
  }
})();

export default {
  refreshAttemptStatsByTopic,
  refreshAttemptStatsBySubtopic,
  refreshDailyActivityHeatmap,
  refreshTopicPerformanceTrend,
  refreshUserProgressTrend,
  getAttemptStatsByTopic,
  getAttemptStatsBySubtopic,
  getDailyActivityHeatmap,
  getTopicPerformanceTrend,
  getUserProgressTrend,
  getStrongWeakTopics,
  aggregateAllAttempts,
};