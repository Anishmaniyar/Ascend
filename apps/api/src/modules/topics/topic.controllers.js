import asyncHandler from "../../utils/asyncHandler.js";
import * as topicService from "./topic.service.js";
import { invalidateTopicCache } from "../cache/redis.client.js";

export const getAllTopics = asyncHandler(async (req, res, next) => {
  const response = await topicService.getAllTopics(req.user?.id);

  return res.status(200).json({
    success: true,
    message: "Topics fetched successfully",
    data: response,
  });
});

export const getAllSheets = asyncHandler(async (req, res, next) => {
  const response = await topicService.getAllSheets(req.user.id);

  return res.status(200).json({
    success: true,
    message: "Company sheets fetched successfully",
    data: response,
  });
});

export const getSheetQuestions = asyncHandler(async (req, res, next) => {
  const response = await topicService.getSheetQuestions(
    req.params.id,
    req.user.id,
  );

  return res.status(200).json({
    success: true,
    message: "Sheet questions fetched successfully",
    data: response,
  });
});

export const getSubtopicById = asyncHandler(async (req, res, next) => {
  const topicId = req.params.id;

  // Invalidate topic cache when subtopics are fetched (topic data may have changed)
  if (req.user.id) {
    await invalidateTopicCache(req.user.id);
  }

  const response = await topicService.getSubTopicById(topicId, req.user.id);

  return res.status(200).json({
    success: true,
    message: "Subtopics fetched successfully",
    data: response,
  });
});