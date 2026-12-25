import asyncHandler from "../../utils/asyncHandler.js";
import * as LeaderboardService from "./leaderboard.service.js";

export const getLeaderboard = asyncHandler(async (req, res, _next) => {
  const { period, sort } = req.query;

  const response = await LeaderboardService.getLeaderboardService(
    req.user.id,
    period,
    sort,
  );

  return res.status(200).json({
    success: true,
    message: "Leaderboard fetched successfully",
    data: response,
  });
});

export const getUserRank = asyncHandler(async (req, res, _next) => {
  const { period } = req.query;
  const userRank = await LeaderboardService.getUserRank(req.user.id, period || "global");

  return res.status(200).json({
    success: true,
    message: "User rank fetched successfully",
    data: userRank,
  });
});

export const getTopUsers = asyncHandler(async (req, res, _next) => {
  const { period, limit } = req.query;
  const limitNum = parseInt(limit) || 50;

  const topUsers = await LeaderboardService.getTopUsers(period || "global", limitNum);

  return res.status(200).json({
    success: true,
    message: "Top users fetched successfully",
    data: topUsers,
  });
});

export const awardXP = asyncHandler(async (req, res, _next) => {
  const { delta, reason, source, sessionId, questionId } = req.body;

  if (!delta || !reason || !source) {
    return res.status(400).json({
      success: false,
      message: "Missing required fields: delta, reason, source",
    });
  }

  const result = await LeaderboardService.awardXP(
    req.user.id,
    delta,
    reason,
    source,
    sessionId,
    questionId,
  );

  return res.status(200).json({
    success: true,
    message: result.alreadyAwarded 
      ? "XP already awarded for this action (idempotent)" 
      : "XP awarded successfully",
    data: {
      alreadyAwarded: result.alreadyAwarded,
      xpAwarded: result.xp,
    },
  });
});

export const rebuildLeaderboards = asyncHandler(async (req, res, _next) => {
  await LeaderboardService.rebuildLeaderboards();

  return res.status(200).json({
    success: true,
    message: "Leaderboards rebuilt successfully from PostgreSQL",
  });
});