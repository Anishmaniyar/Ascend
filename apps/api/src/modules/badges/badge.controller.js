import asyncHandler from "../../utils/asyncHandler.js";
import * as BadgeService from "./badge.service.js";

export const adminListBadges = asyncHandler(async (req, res, _next) => {
  const response = await BadgeService.adminListBadges();
  return res.status(200).json({
    success: true,
    message: "Badges fetched successfully",
    data: response,
  });
});

export const adminCreateBadge = asyncHandler(async (req, res, _next) => {
  const response = await BadgeService.adminCreateBadge(req.body);
  return res.status(201).json({
    success: true,
    message: "Badge created successfully",
    data: response,
  });
});

export const adminUpdateBadge = asyncHandler(async (req, res, _next) => {
  const response = await BadgeService.adminUpdateBadge(req.params.id, req.body);
  return res.status(200).json({
    success: true,
    message: "Badge updated successfully",
    data: response,
  });
});

export const adminDeleteBadge = asyncHandler(async (req, res, _next) => {
  const response = await BadgeService.adminDeleteBadge(req.params.id);
  return res.status(200).json({
    success: true,
    message: "Badge deleted successfully",
    data: response,
  });
});

export const getMyBadges = asyncHandler(async (req, res, _next) => {
  const userId = req.user.id;

  const response = await BadgeService.listBadgesForUser(userId);

  return res.status(200).json({
    success: true,
    message: "User badges fetched successfully",
    data: response,
  });
});
