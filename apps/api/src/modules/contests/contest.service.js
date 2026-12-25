import AppError from "../../utils/AppError.js";
import * as ContestRepository from "./contest.repository.js";
import {
  withCacheAside,
  invalidateCacheKey,
  withBatchCacheAside,
} from "../../cache/redis.client.js";
import { logger } from "../../shared/logger/logger.js";
import { default as redisClient } from "../../cache/redis.client.js";
import prisma from "../../db.js";

// Status derives from wall-clock time on every read — never stored.
export const contestStatus = (contest, now = new Date()) => {
  if (now < contest.startsAt) return "upcoming";
  if (now <= contest.endsAt) return "live";
  return "ended";
};

const toContestDTO = (contest, registered, attempts = null) => {
  const base = {
    id: contest.id,
    title: contest.title,
    description: contest.description,
    type: contest.type,
    company: contest.company,
    difficulty: contest.difficulty,
    startsAt: contest.startsAt,
    endsAt: contest.endsAt,
    durationMin: contest.durationMin,
    totalQuestions: contest.totalQuestions,
    participants: contest._count.registrations,
    registered,
    status: contestStatus(contest),
    questions: (contest.questions || []).map((cq) => ({
      id: cq.question.id,
      title: cq.question.title,
      difficulty: cq.question.difficulty,
      type: cq.question.type,
      options: cq.question.options,
    })),
  };

  // Attempts-only fields (only populated when viewing results)
  if (attempts) {
    const correctAttempts = attempts.filter((a) => a.isCorrect);
    const wrongAttempts = attempts.length - correctAttempts;
    const accuracy =
      attempts.length === 0 ? 0 : Number(((correctAttempts.length / attempts.length) * 100).toFixed(2));
    const timeTaken =
      attempts.length > 0
        ? Math.round(
            (new Date().getTime() - attempts[0].createdAt.getTime()) / 1000,
          )
        : 0;

    return {
      ...base,
      correctAnswers: correctAttempts.length,
      wrongAnswers: wrongAttempts,
      accuracy,
      timeTaken,
    };
  }

  return base;
};

// List contests with user's registration status
export const listContestsService = async (userId) => {
  const [contests, mine] = await Promise.all([
    ContestRepository.findContests(),
    ContestRepository.findUserRegistrations(userId),
  ]);
  return contests.map((c) => toContestDTO(c, mine.has(c.id)));
};

// Get single contest with registration status
export const getContestService = async (contestId, userId) => {
  const contest = await ContestRepository.findContestById(contestId);
  if (!contest) {
    throw new AppError("Contest not found", 404);
  }
  const mine = await ContestRepository.findUserRegistrations(userId);
  const registered = mine.has(contest.id);
  // Also fetch attempts if contest is ended (for results view)
  let attempts = null;
  if (contestStatus(contest) === "ended") {
    attempts = await prisma.contestAttempt.findMany({
      where: { contestId, userId },
      select: { id: true, questionId: true, selectedOptionId: true, isCorrect: true },
    });
  }
  return toContestDTO(contest, registered, attempts);
};

// Submit a contest attempt with server-side deadline enforcement
export const submitContestAttemptService = async (contestId, questionId, selectedOptionId, userId, answeredAt = null) => {
  const contest = await ContestRepository.findContestById(contestId);
  if (!contest) {
    throw new AppError("Contest not found", 404);
  }

  const now = new Date();

  // 1. Contest must be live (not upcoming or ended)
  if (contestStatus(contest) !== "live") {
    const status = contestStatus(contest);
    throw new AppError(
      `Contest is ${status}. Submissions are only accepted during the live period.`,
      400,
    );
  }

  // 2. Server-side deadline validation
  const contestDeadline = contest.endsAt;
  if (now > contestDeadline) {
    throw new AppError("Contest deadline has passed. Submissions are no longer accepted.", 400);
  }

  // 3. Verify user is registered for this contest
  const userRegistrations = await ContestRepository.findUserRegistrations(userId);
  if (!userRegistrations.has(contestId)) {
    throw new AppError("You must be registered for this contest to submit answers.", 403);
  }

  // 4. Verify question belongs to this contest
  const membership = await prisma.contestQuestion.findUnique({
    where: { contestId_questionId: { contestId, questionId } },
  });
  if (!membership) {
    throw new AppError("Question does not belong to this contest", 400);
  }
  const questionExists = await prisma.question.findUnique({
    where: { id: questionId },
  });
  if (!questionExists) {
    throw new AppError("Question not found", 404);
  }

  // 5. Check option belongs to this question
  const option = await prisma.option.findUnique({
    where: { id: selectedOptionId },
    select: { id: true, text: true, isCorrect: true, questionId: true },
  });
  if (!option) {
    throw new AppError("Option not found", 404);
  }
  if (option.questionId !== questionId) {
    throw new AppError("Selected option does not belong to this question", 400);
  }

  // 6. Idempotency check - prevent double submissions
  const existingAttempt = await prisma.contestAttempt.findFirst({
    where: { contestId, questionId, userId },
  });
  if (existingAttempt) {
    throw new AppError("You have already attempted this question in this contest", 409);
  }

  // 7. Create the attempt with server-answered timestamp
  const attempt = await prisma.contestAttempt.create({
    data: {
      contestId,
      questionId,
      userId,
      selectedOptionId,
      isCorrect: option.isCorrect,
    },
  });

  // 8. Calculate running score for this user in this contest
  const userAttempts = await prisma.contestAttempt.findMany({
    where: { contestId, userId },
    select: { isCorrect: true },
  });

  const correctCount = userAttempts.filter((a) => a.isCorrect).length;
  const totalAttempts = userAttempts.length;
  const accuracy =
    totalAttempts === 0 ? 0 : Number(((correctCount / totalAttempts) * 100).toFixed(2));

  return {
    attemptId: attempt.id,
    questionId,
    isCorrect: attempt.isCorrect,
    correctCount,
    totalAttempts,
    accuracy,
  };
};

// Get contest attempts (for results view)
export const getContestAttemptsService = async (contestId, userId) => {
  const attempts = await prisma.contestAttempt.findMany({
    where: { contestId },
    include: {
      user: { select: { id: true, name: true } },
      selectedOption: true,
    },
    orderBy: { createdAt: "asc" },
  });
  return attempts;
};

// Complete contest and calculate final rankings
export const completeContestService = async (contestId) => {
  const contest = await ContestRepository.findContestById(contestId);
  if (!contest) {
    throw new AppError("Contest not found", 404);
  }

  // Contest results are finalized once. An ended contest with no stored
  // results still needs finalization (for example when time ran out before
  // anyone called complete).
  if (contestStatus(contest) === "ended") {
    const existingResults = await prisma.contestResult.findMany({
      where: { contestId },
      include: { user: { select: { id: true, name: true } } },
    });
    if (existingResults.length > 0) {
      return { alreadyCompleted: true, results: existingResults };
    }
  }

  // Get all registered users' attempts
  const allAttempts = await prisma.contestAttempt.findMany({
    where: { contestId },
    include: { user: { select: { id: true, name: true } } },
  });

  // Calculate scores per user
  const userScores = {};

  allAttempts.forEach((attempt) => {
    const userId = attempt.userId;
    if (!userScores[userId]) {
      userScores[userId] = { correct: 0, total: 0 };
    }
    userScores[userId].total += 1;
    if (attempt.isCorrect) {
      userScores[userId].correct += 1;
    }
  });

  // Build results list
  const results = Object.entries(userScores).map(([userId, { correct, total }]) => {
    const accuracy = total === 0 ? 0 : Number(((correct / total) * 100).toFixed(2));
    return {
      userId,
      score: correct, // score = number of correct answers
      totalQuestions: total,
      accuracy,
    };
  });

  // Sort by score (correct answers) descending, then by accuracy descending, then by userId for determinism
  results.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.accuracy !== a.accuracy) return b.accuracy - a.accuracy;
    return a.userId.localeCompare(b.userId);
  });

  // Add rank
  results.forEach((result, index) => {
    result.rank = index + 1;
  });

  // Store results in ContestResult model
  // First, delete any existing results
  await prisma.contestResult.deleteMany({ where: { contestId } });

  // Create results for all participants
  const resultPromises = results.map((result) =>
    prisma.contestResult.create({
      data: {
        contestId,
        userId: result.userId,
        score: result.score,
        correctAnswers: result.score, // alias
        wrongAnswers: result.totalQuestions - result.score,
        accuracy: result.accuracy,
        rank: result.rank,
        timeTaken: 0, // will be filled per-user if needed
      },
    }),
  );

  await Promise.all(resultPromises);

  return {
    alreadyCompleted: false,
    totalParticipants: results.length,
    results,
  };
};

// Get contest results with participant rankings
export const getContestResultsService = async (contestId, userId) => {
  const contest = await ContestRepository.findContestById(contestId);
  if (!contest) {
    throw new AppError("Contest not found", 404);
  }

  // Get stored results
  const results = await prisma.contestResult.findMany({
    where: { contestId },
    include: { user: { select: { id: true, name: true } } },
    orderBy: { rank: "asc" },
  });

  // If no stored results (contest not yet completed), compute on fly
  if (results.length === 0) {
    return { pending: true, contest };
  }

  return {
    pending: false,
    contest,
    results,
  };
};

// Get user's contest attempt history
export const getUserContestAttemptsService = async (userId, contestId = null) => {
  const where = userId ? { userId } : {};
  if (contestId) {
    where.contestId = contestId;
  }
  const attempts = await prisma.contestAttempt.findMany({
    where,
    include: { contest: { select: { id: true, title: true } } },
    orderBy: { createdAt: "desc" },
  });
  return attempts;
};

// Register / unregister for a contest
export const registerService = async (contestId, userId) => {
  const contest = await ContestRepository.findContestById(contestId);
  if (!contest) {
    throw new AppError("Contest not found", 404);
  }

  if (contestStatus(contest) === "ended") {
    throw new AppError("Contest has ended; registration is closed", 400);
  }

  const existing = await ContestRepository.findRegistration(contestId, userId);
  if (existing) {
    throw new AppError("Already registered for this contest", 409);
  }

  return await ContestRepository.createRegistration(contestId, userId);
};

export const unregisterService = async (contestId, userId) => {
  const existing = await ContestRepository.findRegistration(contestId, userId);
  if (!existing) {
    throw new AppError("Registration not found", 404);
  }

  return await ContestRepository.deleteRegistration(contestId, userId);
};

// Admin: create / update / delete contests
export const createContestService = async (data) => {
  if (data.questionIds && data.questionIds.length > 0) {
    const questions = await prisma.question.findMany({ where: { id: { in: data.questionIds } }, select: { id: true } });
    if (questions.length !== data.questionIds.length) {
      throw new AppError("One or more questions do not exist", 404);
    }
  }
  return await ContestRepository.createContest(data);
};

export const updateContestService = async (contestId, data) => {
  const existing = await ContestRepository.findContestById(contestId);
  if (!existing) {
    throw new AppError("Contest not found", 404);
  }
  return await ContestRepository.updateContest(contestId, data);
};

export const deleteContestService = async (contestId) => {
  const existing = await ContestRepository.findContestById(contestId);
  if (!existing) {
    throw new AppError("Contest not found", 404);
  }
  return await ContestRepository.deleteContest(contestId);
};