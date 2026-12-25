import asyncHandler from "../../utils/asyncHandler.js";
import * as practiceService from "./practice-session.service.js";
import { logger } from "../../shared/logger/logger.js";

export const startPracticeSession = asyncHandler(async (req, res, _next) => {
  const userId = req.user.id;

  const { subtopicId, sheetId, mode } = req.body;

  const response = await practiceService.createPracticeSessionService(
    userId,
    subtopicId,
    mode,
    sheetId,
  );

  // Business state-change: session row created (or active one resumed).
  logger.info(
    {
      event: "practice.session.started",
      requestId: res.locals?.requestId,
      userId,
      sessionId: response?.id,
      subtopicId,
      sheetId: sheetId ?? undefined,
      mode,
    },
    "PRACTICE SESSION STARTED",
  );

  return res.status(201).json({
    success: true,
    message: "Practice session created successfully",
    data: response,
  });
});

export const getPracticeSession = asyncHandler(async (req, res, _next) => {
  const userId = req.user.id;
  const sessionId = req.params.id;

  const response = await practiceService.getPracticeSessionById(
    userId,
    sessionId,
  );

  return res.status(200).json({
    success: true,
    message: "Practice session fetched successfully",
    data: response,
  });
});

export const submitAnswer = asyncHandler(async (req, res, _next) => {
  const userId = req.user.id;
  const sessionId = req.params.id;
  const { questionId, selectedOptionId } = req.body;
  const submittedAt = new Date();

  const response = await practiceService.submitAttemptService(
    sessionId,
    questionId,
    selectedOptionId,
    userId,
    submittedAt,
  );

  // State-change + badge trigger. Failures (403/404/409) go via error.middleware.
  logger.info(
    {
      event: "practice.attempt.submitted",
      requestId: res.locals?.requestId,
      userId,
      sessionId,
      questionId,
      isCorrect: response?.isCorrect,
    },
    "PRACTICE ATTEMPT SUBMITTED",
  );

  return res.status(201).json({
    success: true,
    message: "Answer submitted successfully",
    data: response,
  });
});

export const toggleReviewMark = asyncHandler(async (req, res, _next) => {
  const userId = req.user.id;
  const sessionId = req.params.id;
  const { questionId } = req.body;

  const response = await practiceService.toggleReviewMarkService(
    sessionId,
    questionId,
    userId,
  );

  return res.status(200).json({
    success: true,
    message: "Review mark toggled successfully",
    data: response,
  });
});

export const completePracticeSession = asyncHandler(async (req, res, _next) => {
  const sessionId = req.params.id;
  const userId = req.user.id;

  const response = await practiceService.completePracticeSessionService(
    userId,
    sessionId,
  );

  // Terminal state — unlocks badges.
  logger.info(
    {
      event: "practice.session.completed",
      requestId: res.locals?.requestId,
      userId,
      sessionId,
    },
    "PRACTICE SESSION COMPLETED",
  );

  return res.status(200).json({
    success: true,
    message: "Practice Session Completed successfully",
    data: response,
  });
});

export const getResults = asyncHandler(async (req, res, _next) => {
  const sessionId = req.params.id;
  const userId = req.user.id;

  const response = await practiceService.calculatePracticeResults(
    userId,
    sessionId,
  );

  return res.status(200).json({
    success: true,
    message: "Results fetched successfully",
    data: response,
  });
});