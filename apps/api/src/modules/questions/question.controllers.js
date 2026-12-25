import asyncHandler from "../../utils/asyncHandler.js";
import * as questionService from "./question.service.js";
import * as questionVersionService from "./question-version.service.js";

export const getQuestions = asyncHandler(async (req, res, _next) => {
  const {
    subtopicId,
    difficulty,
    companyName,
    search,
    cursor,
    limit,
    sortBy,
    sortOrder,
  } = req.query;

  const response = await questionService.getQuestions(
    subtopicId,
    { difficulty, companyName, search, cursor, limit: limit ? Number(limit) : undefined, sortBy, sortOrder }
  );

  return res.status(200).json({
    success: true,
    message: "Questions fetched successfully",
    data: response.data,
    hasMore: response.hasMore,
    nextCursor: response.nextCursor,
  });
});

export const getQuestionDetails = asyncHandler(async (req, res, _next) => {
  const { questionId } = req.params;

  const response = await questionService.getQuestionDetails(questionId);

  return res.status(200).json({
    success: true,
    message: "Question details fetched successfully",
    data: response?.data ?? response,
  });
});

export const getQuestionVersionHistory = asyncHandler(async (req, res, _next) => {
  const { questionId } = req.params;
  const { limit, offset } = req.query;

  const versions = await questionVersionService.getQuestionVersionHistory(
    questionId,
    {
      limit: limit ? Number(limit) : undefined,
      offset: offset ? Number(offset) : undefined,
    }
  );

  return res.status(200).json({
    success: true,
    message: "Question version history fetched successfully",
    data: versions,
  });
});

export const getCurrentQuestionVersion = asyncHandler(async (req, res, _next) => {
  const { questionId } = req.params;

  const version = await questionVersionService.getCurrentQuestionVersion(
    questionId
  );

  return res.status(200).json({
    success: true,
    message: "Current question version fetched successfully",
    data: version,
  });
});

export const updateQuestionWithVersioning = asyncHandler(async (req, res, _next) => {
  const { questionId } = req.params;

  const result = await questionVersionService.updateQuestionWithVersioning(
    questionId,
    req.user.id,
    req.body
  );

  return res.status(200).json({
    success: true,
    message: "Question updated with versioning successfully",
    data: result,
  });
});