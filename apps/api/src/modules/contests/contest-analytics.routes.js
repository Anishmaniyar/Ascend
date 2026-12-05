import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.middleware.js";
import { requirePermission } from "../../middleware/requirePermission.middleware.js";
import * as AnalyticsService from "./contest-analytics.service.js";

const analyticsRouter = Router();

// Public analytics endpoints

analyticsRouter.get(
  "/topics/:topicId/accuracy",
  authenticate,
  requirePermission("contests:read"),
  async (req, res, next) => {
    try {
      const topicId = req.params.topicId;
      const stats = await AnalyticsService.getAttemptStatsByTopic(topicId);
      return res.status(200).json({
        success: true,
        message: "Topic accuracy statistics fetched successfully",
        data: { topicId, stats },
      });
    } catch (error) {
      next(error);
    }
  },
);

analyticsRouter.get(
  "/subtopics/:subtopicId/accuracy",
  authenticate,
  requirePermission("contests:read"),
  async (req, res, next) => {
    try {
      const subtopicId = req.params.subtopicId;
      const stats = await AnalyticsService.getAttemptStatsBySubtopic(subtopicId);
      return res.status(200).json({
        success: true,
        message: "Subtopic accuracy statistics fetched successfully",
        data: { subtopicId, stats },
      });
    } catch (error) {
      next(error);
    }
  },
);

analyticsRouter.get(
  "/heatmap/daily",
  authenticate,
  requirePermission("contests:read"),
  async (req, res, next) => {
    try {
      const days = parseInt(req.query.days) || 30;
      const heatmap = await AnalyticsService.getDailyActivityHeatmap(days);
      return res.status(200).json({
        success: true,
        message: "Daily activity heatmap fetched successfully",
        data: { days, heatmap },
      });
    } catch (error) {
      next(error);
    }
  },
);

analyticsRouter.get(
  "/topics/:topicId/trend",
  authenticate,
  requirePermission("contests:read"),
  async (req, res, next) => {
    try {
      const topicId = req.params.topicId;
      const months = parseInt(req.query.months) || 3;
      const trend = await AnalyticsService.getTopicPerformanceTrend(topicId, months);
      return res.status(200).json({
        success: true,
        message: "Topic performance trend fetched successfully",
        data: { topicId, months, trend },
      });
    } catch (error) {
      next(error);
    }
  },
);

analyticsRouter.get(
  "/users/:userId/progress",
  authenticate,
  requirePermission("contests:read"),
  async (req, res, next) => {
    try {
      const userId = req.params.userId;
      const months = parseInt(req.query.months) || 3;
      const progress = await AnalyticsService.getUserProgressTrend(userId, months);
      return res.status(200).json({
        success: true,
        message: "User progress trend fetched successfully",
        data: { userId, months, progress },
      });
    } catch (error) {
      next(error);
    }
  },
);

analyticsRouter.get(
  "/users/:userId/strong-weak-topics",
  authenticate,
  requirePermission("contests:read"),
  async (req, res, next) => {
    try {
      const userId = req.params.userId;
      const strongWeak = await AnalyticsService.getStrongWeakTopics(userId);
      return res.status(200).json({
        success: true,
        message: "Strong and weak topics identified successfully",
        data: { userId, strongWeak },
      });
    } catch (error) {
      next(error);
    }
  },
);

// Admin endpoints for background aggregation

analyticsRouter.post(
  "/admin/aggregate",
  authenticate,
  requirePermission("contests:admin"),
  async (req, res, next) => {
    try {
      await AnalyticsService.aggregateAllAttempts();
      return res.status(200).json({
        success: true,
        message: "Background aggregation triggered successfully",
      });
    } catch (error) {
      next(error);
    }
  },
);

analyticsRouter.get(
  "/admin/cache-status",
  authenticate,
  requirePermission("contests:admin"),
  async (req, res, next) => {
    try {
      const cacheStats = {
        attemptsByTopic: analyticsService.analyticsCache.attemptsByTopic.size,
        attemptsBySubtopic: analyticsService.analyticsCache.attemptsBySubtopic.size,
        dailyHeatmap: analyticsService.analyticsCache.dailyHeatmap.size,
        topicTrends: analyticsService.analyticsCache.topicTrends.size,
        userProgress: analyticsService.analyticsCache.userProgress.size,
      };
      return res.status(200).json({
        success: true,
        message: "Analytics cache status retrieved successfully",
        data: { cacheStats },
      });
    } catch (error) {
      next(error);
    }
  },
);

export default analyticsRouter;