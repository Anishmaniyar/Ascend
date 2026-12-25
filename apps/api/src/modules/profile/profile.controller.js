import asyncHandler from "../../utils/asyncHandler.js";
import * as ProfileService from "./profile.service.js";
import { logger } from "../../shared/logger/logger.js";
import AppError from "../../utils/AppError.js";

export const getProfile = asyncHandler(async (req, res, _next) => {
  const userId = req.user.id;

  const response = await ProfileService.getProfileService(userId);

  return res.status(200).json({
    success: true,
    message: "User profile data fetched successfully",
    data: response,
  });
});

export const getProfileStats = asyncHandler(async (req, res, _next) => {
  const userId = req.user.id;

  const response = await ProfileService.getProfileStatsService(userId);

  return res.status(200).json({
    success: true,
    message: "User profile stats fetched successfully",
    data: response,
  });
});

export const getPracticeHistory = asyncHandler(async (req, res, _next) => {
  const userId = req.user.id;

  const response = await ProfileService.getPracticeHistoryService(userId);

  return res.status(200).json({
    success: true,
    message: "User practice history fetched successfully",
    data: response.data,
  });
});

export const getActivityHeatmap = asyncHandler(async (req, res, _next) => {
  const userId = req.user.id;

  const response = await ProfileService.getUserHeatmapData(userId);

  return res.status(200).json({
    success: true,
    message: "User activity analytics timeline generated successfully",
    data: response.data,
  });
});

export const updateProfile = asyncHandler(async (req, res, _next) => {
  const userId = req.user.id;

  // Batch save: frontend sends all dirty fields in ONE PATCH.
  // Nothing is permanent until this call — modal edits stay local.
  // Reject empty payloads so a no-op Save can't hit the DB.
  const updatedFields = Object.keys(req.body ?? {});
  if (updatedFields.length === 0) {
    throw new AppError("No profile fields to update", 400);
  }

  const response = await ProfileService.updateProfileService(userId, req.body);

  // Log field NAMES only, never values (bio/location are PII-adjacent).
  logger.info(
    {
      event: "profile.updated",
      requestId: res.locals?.requestId,
      userId,
      updatedFields,
    },
    "PROFILE UPDATED",
  );

  return res.status(200).json({
    success: true,
    message: "User profile updated successfully",
    data: response,
  });
});

// Phase 12 (V1): avatar is a URL field on Profile. Raw image upload goes
// Frontend → object storage → avatarUrl → PATCH /profile (see design doc).
// This endpoint clears a custom avatar (falls back to initials/Google image).
export const deleteAvatar = asyncHandler(async (req, res, _next) => {
  const userId = req.user.id;

  const response = await ProfileService.clearAvatarService(userId);

  return res.status(200).json({
    success: true,
    message: "Profile avatar removed successfully",
    data: response,
  });
});

export const getContinueSession = asyncHandler(async (req, res, _next) => {
  const userId = req.user.id;

  const response = await ProfileService.getContinueSessionService(userId);

  return res.status(200).json({
    success: true,
    message: "Continue-practice session fetched successfully",
    data: response ? response.data : null,
  });
});

export const getRecommendations = asyncHandler(async (req, res, _next) => {
  const userId = req.user.id;

  const response = await ProfileService.getRecommendationsService(userId);

  return res.status(200).json({
    success: true,
    message: "Topic recommendations fetched successfully",
    data: response,
  });
});

export const getSkills = asyncHandler(async (req, res, _next) => {
  const userId = req.user.id;

  const response = await ProfileService.calculateSkills(userId);

  return res.status(200).json({
    success: true,
    message: "Skills fetched successfully",
    data: response.data,
  });
});

export const getProgress = asyncHandler(async (req, res, _next) => {
  const userId = req.user.id;

  const response = await ProfileService.getProgressService(userId);

  return res.status(200).json({
    success: true,
    message: "Progress overview fetched successfully",
    data: response,
  });
});
