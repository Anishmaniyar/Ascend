import asyncHandler from "../../utils/asyncHandler.js";
import * as DiscussionService from "./discussion.service.js";
import { logger } from "../../shared/logger/logger.js";

export const getDiscussions = asyncHandler(async (req, res, _next) => {
  const parsedPage = Number.parseInt(req.query.page, 10);
  const parsedLimit = Number.parseInt(req.query.limit, 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const limit = Number.isFinite(parsedLimit)
    ? Math.min(Math.max(parsedLimit, 1), 100)
    : 20;
  const allowedSorts = new Set(["newest", "oldest", "mostLiked"]);
  const sort = allowedSorts.has(req.query.sort) ? req.query.sort : "newest";
  const response = await DiscussionService.listDiscussionsService({ page, limit, sort });

  return res.status(200).json({
    success: true,
    message: "Discussions fetched successfully",
    data: response,
  });
});

export const getDiscussion = asyncHandler(async (req, res, _next) => {
  const response = await DiscussionService.getDiscussionService(req.params.id, req.user.id);

  return res.status(200).json({
    success: true,
    message: "Discussion fetched successfully",
    data: response,
  });
});

export const createDiscussion = asyncHandler(async (req, res, _next) => {
  const response = await DiscussionService.createDiscussionService(
    req.user.id,
    req.body,
  );

  logger.info(
    {
      event: "discussion.created",
      requestId: res.locals?.requestId,
      userId: req.user.id,
      discussionId: response?.id,
    },
    "DISCUSSION CREATED",
  );

  return res.status(201).json({
    success: true,
    message: "Discussion created successfully",
    data: response,
  });
});

export const updateDiscussion = asyncHandler(async (req, res, _next) => {
  const response = await DiscussionService.updateDiscussionService(
    req.params.id,
    req.user.id,
    req.body,
    req.user.role === "ADMIN",
  );

  return res.status(200).json({
    success: true,
    message: "Discussion updated successfully",
    data: response,
  });
});

export const deleteDiscussion = asyncHandler(async (req, res, _next) => {
  const response = await DiscussionService.deleteDiscussionService(
    req.params.id,
    req.user.id,
    req.user.role === "ADMIN",
  );

  return res.status(200).json({
    success: true,
    message: "Discussion deleted successfully",
    data: response,
  });
});

export const createComment = asyncHandler(async (req, res, _next) => {
  const response = await DiscussionService.createCommentService(
    req.params.id,
    req.user.id,
    req.body.content,
  );

  return res.status(201).json({
    success: true,
    message: "Comment created successfully",
    data: response,
  });
});

export const createReply = asyncHandler(async (req, res, _next) => {
  const response = await DiscussionService.createReplyService(
    req.params.commentId,
    req.user.id,
    req.body.content,
  );

  return res.status(201).json({
    success: true,
    message: "Reply created successfully",
    data: response,
  });
});

export const likeDiscussion = asyncHandler(async (req, res, _next) => {
  const response = await DiscussionService.likeDiscussionService(
    req.params.id,
    req.user.id,
  );

  return res.status(200).json({
    success: true,
    message: "Discussion liked",
    data: response,
  });
});

export const unlikeDiscussion = asyncHandler(async (req, res, _next) => {
  const response = await DiscussionService.unlikeDiscussionService(
    req.params.id,
    req.user.id,
  );

  return res.status(200).json({
    success: true,
    message: "Discussion unliked",
    data: response,
  });
});