import asyncHandler from "../../utils/asyncHandler.js";
import * as ContestService from "./contest.service.js";
import { logger } from "../../shared/logger/logger.js";

export const getContests = asyncHandler(async (req, res, next) => {
  const response = await ContestService.listContestsService(req.user.id);

  return res.status(200).json({
    success: true,
    message: "Contests fetched successfully",
    data: response,
  });
});

export const getContest = asyncHandler(async (req, res, next) => {
  const response = await ContestService.getContestService(
    req.params.id,
    req.user.id,
  );

  return res.status(200).json({
    success: true,
    message: "Contest fetched successfully",
    data: response,
  });
});

export const register = asyncHandler(async (req, res, next) => {
  const response = await ContestService.registerService(
    req.params.id,
    req.user.id,
  );

  logger.info(
    {
      event: "contest.registered",
      requestId: res.locals?.requestId,
      userId: req.user.id,
      contestId: req.params.id,
    },
    "CONTEST REGISTERED",
  );

  return res.status(201).json({
    success: true,
    message: "Registered for contest successfully",
    data: response,
  });
});

export const unregister = asyncHandler(async (req, res, next) => {
  const response = await ContestService.unregisterService(
    req.params.id,
    req.user.id,
  );

  logger.info(
    {
      event: "contest.unregistered",
      requestId: res.locals?.requestId,
      userId: req.user.id,
      contestId: req.params.id,
    },
    "CONTEST UNREGISTERED",
  );

  return res.status(200).json({
    success: true,
    message: "Contest registration removed successfully",
    data: response,
  });
});

export const submitAttempt = asyncHandler(async (req, res, next) => {
  const { questionId, selectedOptionId } = req.body;
  const response = await ContestService.submitContestAttemptService(
    req.params.id,
    questionId,
    selectedOptionId,
    req.user.id,
  );

  logger.info(
    {
      event: "contest.attempt.submitted",
      requestId: res.locals?.requestId,
      userId: req.user.id,
      contestId: req.params.id,
      questionId,
      isCorrect: response.isCorrect,
    },
    "CONTEST ATTEMPT SUBMITTED",
  );

  return res.status(201).json({
    success: true,
    message: "Contest answer submitted successfully",
    data: response,
  });
});

export const getContestResults = asyncHandler(async (req, res, next) => {
  const response = await ContestService.getContestResultsService(
    req.params.id,
    req.user.id,
  );

  if (response.pending) {
    return res.status(200).json({
      success: true,
      message: "Contest not yet completed. Waiting for completion.",
      data: {
        contest: response.contest,
        pending: true,
      },
    });
  }

  return res.status(200).json({
    success: true,
    message: "Contest results fetched successfully",
    data: {
      contest: {
        id: response.contest.id,
        title: response.contest.title,
        endsAt: response.contest.endsAt,
      },
      results: response.results,
    },
  });
});

export const completeContest = asyncHandler(async (req, res, next) => {
  const response = await ContestService.completeContestService(req.params.id);

  if (response.alreadyCompleted) {
    return res.status(200).json({
      success: true,
      message: "Contest has already been completed.",
      data: {
        alreadyCompleted: true,
        totalParticipants: response.totalParticipants,
        results: response.results,
      },
    });
  }

  logger.info(
    {
      event: "contest.completed",
      requestId: res.locals?.requestId,
      actorId: req.user?.id,
      contestId: req.params.id,
    },
    "CONTEST COMPLETED",
  );

  return res.status(200).json({
    success: true,
    message: "Contest completed successfully. Rankings generated.",
    data: {
      alreadyCompleted: false,
      totalParticipants: response.totalParticipants,
      results: response.results,
    },
  });
});

export const getUserContestAttempts = asyncHandler(async (req, res, next) => {
  const response = await ContestService.getUserContestAttemptsService(
    req.user.id,
    req.params.contestId ? req.params.contestId : null,
  );

  return res.status(200).json({
    success: true,
    message: "User's contest attempts fetched successfully",
    data: response,
  });
});

export const createContest = asyncHandler(async (req, res, next) => {
  const response = await ContestService.createContestService(req.body);

  return res.status(201).json({
    success: true,
    message: "Contest created successfully",
    data: response,
  });
});

export const updateContest = asyncHandler(async (req, res, next) => {
  const response = await ContestService.updateContestService(
    req.params.id,
    req.body,
  );

  return res.status(200).json({
    success: true,
    message: "Contest updated successfully",
    data: response,
  });
});

export const deleteContest = asyncHandler(async (req, res, next) => {
  await ContestService.deleteContestService(req.params.id);

  return res.status(200).json({
    success: true,
    message: "Contest deleted successfully",
  });
});