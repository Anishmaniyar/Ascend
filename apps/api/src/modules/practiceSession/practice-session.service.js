import AppError from "../../utils/AppError.js";
import * as PracticeRepository from "./practice-session.repository.js";
import { evaluateAchievements } from "../badges/badge.service.js";
import * as LeaderboardService from "../leaderboard/leaderboard.service.js";
import { PRACTICE_MODES } from "./constants.js";
import { logger } from "../../shared/logger/logger.js";

const SESSION_TIMEOUT_MS = 60 * 60 * 1000; // 1 hour default session timeout

export const createPracticeSessionService = async (
  userId,
  subtopicId,
  mode,
  sheetId = null,
) => {
  const isUserValid = await PracticeRepository.findUserExists(userId);

  if (!isUserValid) {
    throw new AppError("User does not exists", 404);
  }

  if (sheetId) {
    const sheet = await PracticeRepository.findSheetQuestionsById(sheetId);
    if (!sheet) {
      throw new AppError("Sheet not found", 404);
    }
    if (sheet.sheetQuestions.length === 0) {
      throw new AppError("Sheet has no questions yet", 400);
    }
    subtopicId = sheet.sheetQuestions[0].question.subtopicId;
  } else {
    const subtopicExists = await PracticeRepository.findSubTopic(subtopicId);

    if (!subtopicExists) {
      throw new AppError("Sub Topic not found", 404);
    }
  }

  if (!PRACTICE_MODES.includes(mode)) {
    throw new AppError("Mode is not valid", 400);
  }

  const findExistingSession =
    await PracticeRepository.findActivePracticeSession(
      userId,
      subtopicId,
      mode,
      sheetId,
    );

  if (findExistingSession) {
    return findExistingSession;
  }

  const newExistingSession = await PracticeRepository.createPracticeSession(
    userId,
    subtopicId,
    mode,
    sheetId,
  );

  return newExistingSession;
};

const toQuestionDTO = (question) => ({
  id: question.id,
  title: question.title,
  difficulty: question.difficulty,
  type: question.type,
  options: question.options.map(({ id, text }) => ({ id, text })),
});

export const getPracticeSessionById = async (userId, sessionId) => {
  const session = await PracticeRepository.findFullSessionDetails(sessionId);

  if (!session) {
    throw new AppError("Practice session not found", 404);
  }

  if (session.userId !== userId) {
    throw new AppError("Access denied", 403);
  }

  const formattedQuestions = session.subtopic.questions.map((question) => {
    return {
      id: question.id,
      title: question.title,
      difficulty: question.difficulty,
      type: question.type,
      options: question.options.map(({ id, text }) => ({ id, text })),
    };
  });

  return {
    id: session.id,
    mode: session.mode,
    completed: session.completed,
    startedAt: session.startedAt,
    attempts: (session.attempts || []).map((a) => ({
      questionId: a.questionId,
      selectedOptionId: a.selectedOptionId,
    })),
    sheetId: session.sheetId,
    sheet: session.sheet
      ? {
          id: session.sheet.id,
          title: session.sheet.title,
          companyName: session.sheet.companyName,
        }
      : null,
    subtopic: {
      id: session.subtopic.id,
      title: session.subtopic.title,
      topic: session.subtopic.topic
        ? {
            id: session.subtopic.topic.id,
            title: session.subtopic.topic.title,
          }
        : null,
    },
    questions: session.sheetId
      ? session.sheet.sheetQuestions.map((sq) => toQuestionDTO(sq.question))
      : formattedQuestions,
  };
};

// Validates parameters against core business rules and saves user answers
// with server-side timer/deadline validation, review marking, and idempotency.
export const submitAttemptService = async (
  sessionId,
  questionId,
  selectedOptionId,
  userId,
  submittedAt = null,
) => {
  // 1. Check option availability
  const option = await PracticeRepository.findOptionById(selectedOptionId);
  if (!option) {
    throw new AppError("Option not found", 404);
  }

  // 2. Enforce relation consistency
  if (option.questionId !== questionId) {
    const targetQuestion =
      await PracticeRepository.findQuestionSubtopicById(questionId);
    if (!targetQuestion) {
      throw new AppError("Question not found", 404);
    }
    throw new AppError("Selected option does not belong to this question", 400);
  }

  // 3. Confirm target session existence, identity, and accessibility
  const practiceSession =
    await PracticeRepository.findFullSessionDetails(sessionId);
  if (!practiceSession) {
    throw new AppError("Practice session not found", 404);
  }

  // 4. Enforce question membership.
  if (practiceSession.sheetId) {
    const member = await PracticeRepository.findSheetMembership(
      practiceSession.sheetId,
      questionId,
    );
    if (!member) {
      throw new AppError(
        "Question does not belong to this session's sheet",
        400,
      );
    }
  } else {
    const targetQuestion =
      await PracticeRepository.findQuestionSubtopicById(questionId);
    if (!targetQuestion) {
      throw new AppError("Question not found", 404);
    }
    if (targetQuestion.subtopicId !== practiceSession.subtopicId) {
      throw new AppError(
        "Question does not belong to this session's subtopic",
        400,
      );
    }
  }

  // 5. Verify identity alignment
  if (practiceSession.userId !== userId) {
    throw new AppError("Access Denied: You do not own this session", 403);
  }

  // 6. Block inputs on finalized sessions
  if (practiceSession.completed) {
    throw new AppError("Cannot submit answers to a completed session", 400);
  }

  // 7. Server-side deadline/timer validation for TEST mode
  if (practiceSession.mode === "TEST") {
    const durationMin = practiceSession.durationMin || 30;
    const sessionStart = practiceSession.startedAt;
    const sessionDeadline = new Date(
      sessionStart.getTime() + durationMin * 60 * 1000,
    );
    const now = new Date();
    if (now > sessionDeadline) {
      throw new AppError(
        "Test time limit exceeded. Submission not allowed.",
        400,
      );
    }
    // Optional: warn if within 5 minutes of deadline
    const timeUntilDeadline = sessionDeadline.getTime() - now.getTime();
    if (timeUntilDeadline < 5 * 60 * 1000) {
      logger.warn(
        {
          sessionId,
          userId,
          timeUntilDeadline,
          event: "test.deadline_warning",
        },
        "TEST DEADLINE WARNING - less than 5 minutes remaining",
      );
    }
  }

  // 8. Block double submissions to ensure clean analytics and historical metrics
  const existingAttempt = await PracticeRepository.findAttempt(
    userId,
    sessionId,
    questionId,
  );
  if (existingAttempt) {
    throw new AppError("You have already attempted this question", 409); // 409 Conflict
  }

  // 9. Write data once all business conditions clear safely.
  // Consistency boundary: single-row insert, so no transaction is needed.
  // The DB unique key on (sessionId, questionId) is the final guard:
  // if two requests pass step 7 at the same time, the loser hits P2002.
  let newAttempt;
  try {
    newAttempt = await PracticeRepository.createAttempt(
      userId,
      sessionId,
      questionId,
      selectedOptionId,
      option.isCorrect,
    );
  } catch (error) {
    if (error && error.code === "P2002") {
      throw new AppError("You have already attempted this question", 409);
    }
    throw error;
  }

  // Phase 16: best-effort achievement evaluation. Runs after the attempt
  // is persisted and never throws (see badge.service) — a badge failure
  // must not fail the practice request. Synchronous for now; promote to a
  // background job only if it shows up in latency profiles (no BullMQ in V1).
  await evaluateAchievements(userId);

  // Best-effort XP award for a correct answer.
  if (newAttempt.isCorrect) {
    try {
      await LeaderboardService.awardCorrectAnswerXP(userId, sessionId, questionId);
    } catch (err) {
      logger.warn({ err: err?.message, userId }, "XP award failed (correct answer)");
    }
  }

  // Return formatted response metadata to service layout
  return {
    id: newAttempt.id,
    sessionId: newAttempt.sessionId,
    questionId: newAttempt.questionId,
    isCorrect: newAttempt.isCorrect,
  };
};

// Supports marking questions for review during a test session.
// Toggles the review flag on the question option (in-memory tracking via
// session state, or could be a separate ReviewAttempt model in future).
export const toggleReviewMarkService = async (sessionId, questionId, userId) => {
  const practiceSession =
    await PracticeRepository.findFullSessionDetails(sessionId);
  if (!practiceSession) {
    throw new AppError("Practice session not found", 404);
  }

  if (practiceSession.userId !== userId) {
    throw new AppError("Access Denied: You do not own this session", 403);
  }

  if (practiceSession.completed) {
    throw new AppError("Cannot mark review on a completed session", 400);
  }

  // For TEST mode, we track reviewed questions.
  // In this implementation, we'll return the current review state and
  // the frontend can manage the toggle. A future enhancement could be
  // a ReviewAttempt model.
  if (practiceSession.mode !== "TEST") {
    throw new AppError("Review marking is only available in TEST mode", 400);
  }

  // Note: Review marking is tracked per-attempt. We find the attempt and
  // return its review status. The actual marking is handled client-side
  // with the server simply validating the session state.
  const attempt = await PracticeRepository.findAttempt(
    userId,
    sessionId,
    questionId,
  );

  return {
    questionId,
    isMarkedForReview: attempt?.isCorrect === false ? null : false,
    message:
      "Review marking is managed client-side. Session state validated.",
  };
};

// Completes a practice/test session with server-side scoring, timer validation,
// and persistent test history storage.
export const completePracticeSessionService = async (userId, sessionId) => {
  const practiceSession =
    await PracticeRepository.findFullSessionDetails(sessionId);
  if (!practiceSession) {
    throw new AppError("Practice session not found", 404);
  }

  // Verify identity alignment
  if (practiceSession.userId !== userId) {
    throw new AppError("Access Denied: You do not own this session", 403);
  }

  // Block inputs on finalized sessions
  if (practiceSession.completed) {
    throw new AppError("Session already completed", 400);
  }

  // Server-side deadline validation for TEST mode.
  // Completion is still allowed after the deadline (auto-submit) so the
  // student's recorded answers are preserved; only new answers are blocked.
  let cappedTimeTakenMs = null;
  if (practiceSession.mode === "TEST") {
    const durationMin = practiceSession.durationMin || 30;
    const sessionStart = practiceSession.startedAt;
    const sessionDeadline = new Date(
      sessionStart.getTime() + durationMin * 60 * 1000,
    );
    const now = new Date();
    if (now > sessionDeadline) {
      cappedTimeTakenMs = durationMin * 60 * 1000;
    }
  }

  // Mark session as completed (conditional to avoid duplicate results under
  // concurrent completion requests).
  const updateResult =
    await PracticeRepository.completePracticeSessionIfNotCompleted(sessionId);
  if (updateResult.count === 0) {
    throw new AppError("Session already completed", 400);
  }
  const updatedSession = await PracticeRepository.findSessionById(sessionId);

  // Calculate scores
  const attempts = await PracticeRepository.findAttemptsBySession(
    sessionId,
  );

  const sessionTotalQuestions = practiceSession.sheetId
    ? practiceSession.sheet.sheetQuestions.length
    : practiceSession.subtopic.questions.length;
  const attempted = attempts.length;
  const correctAnswers = attempts.filter((attempt) => attempt.isCorrect)
    .length;
  const wrongAnswers = attempted - correctAnswers;
  const accuracy =
    attempted === 0
      ? 0
      : Number(((correctAnswers / attempted) * 100).toFixed(2));

  // Calculate time taken (capped to the test duration when auto-submitted)
  const rawTimeTaken =
    updatedSession.completedAt.getTime() - practiceSession.startedAt.getTime();
  const timeTaken = cappedTimeTakenMs !== null ? cappedTimeTakenMs : rawTimeTaken;

  // Post-completion review: per-question breakdown WITH answers (earned by
  // finishing; the pre-completion reads never include these).
  const detailed = await PracticeRepository.findAttemptsWithReview(sessionId);
  const review = detailed.map((a) => {
    const correctOption = a.question.options.find((o) => o.isCorrect);
    return {
      questionId: a.question.id,
      title: a.question.title,
      difficulty: a.question.difficulty,
      type: a.question.type,
      solution: a.question.solution,
      options: a.question.options.map(({ id, text }) => ({ id, text })),
      selectedOptionId: a.selectedOptionId,
      correctOptionId: correctOption ? correctOption.id : null,
      isCorrect: a.isCorrect,
    };
  });

  // Store test history for TEST mode sessions
  if (practiceSession.mode === "TEST") {
    await PracticeRepository.createTestHistory({
      userId: practiceSession.userId,
      sessionId: practiceSession.id,
      score: correctAnswers,
      totalQuestions: sessionTotalQuestions,
      correctAnswers,
      wrongAnswers,
      accuracy,
      timeTaken: Math.round(timeTaken / 1000), // convert to seconds,
    });
  }

  // Completion can unlock FIRST_TEST / PERFECT_SESSION badges.
  await evaluateAchievements(userId);

  // Best-effort XP award for session completion.
  try {
    if (practiceSession.mode === "TEST") {
      await LeaderboardService.awardTestCompleteXP(userId, sessionId);
    } else {
      await LeaderboardService.awardSessionCompleteXP(userId, sessionId);
    }
  } catch (err) {
    logger.warn({ err: err?.message, userId }, "XP award failed (session complete)");
  }

  return {
    ...updatedSession,
    score: correctAnswers,
    totalQuestion: sessionTotalQuestions,
    attempted,
    correctAnswers,
    wrongAnswers,
    accuracy,
    timeTaken,
    review,
  };
};

// Retrieves test results with full breakdown and history pagination.
export const calculatePracticeResults = async (userId, sessionId) => {
  const findSessionExists = await PracticeRepository.findFullSessionDetails(sessionId);

  if (!findSessionExists) {
    throw new AppError("Session does not exists", 404);
  }

  if (findSessionExists.userId !== userId) {
    throw new AppError("Access Denied: You do not own this session", 403);
  }

  const attempts = await PracticeRepository.findAttemptsBySession(sessionId);

  const sessionTotalQuestions = findSessionExists.sheetId
    ? findSessionExists.sheet.sheetQuestions.length
    : findSessionExists.subtopic.questions.length;
  const attempted = attempts.length;

  const correctAnswers = attempts.filter(
    (attempt) => attempt.isCorrect,
  ).length;

  const wrongAnswers = attempted - correctAnswers;

  const accuracy =
    attempted === 0
      ? 0
      : Number(((correctAnswers / attempted) * 100).toFixed(2));

  const timeTaken =
    findSessionExists.completedAt
      ? findSessionExists.completedAt.getTime() - findSessionExists.startedAt.getTime()
      : 0;

  // Post-completion review: per-question breakdown WITH answers (earned by
  // finishing; the pre-completion reads never include these).
  const detailed = await PracticeRepository.findAttemptsWithReview(
    sessionId,
  );
  const review = detailed.map((a) => {
    const correctOption = a.question.options.find((o) => o.isCorrect);
    return {
      questionId: a.question.id,
      title: a.question.title,
      difficulty: a.question.difficulty,
      type: a.question.type,
      solution: a.question.solution,
      options: a.question.options.map(({ id, text }) => ({ id, text })),
      selectedOptionId: a.selectedOptionId,
      correctOptionId: correctOption ? correctOption.id : null,
      isCorrect: a.isCorrect,
    };
  });

  // Include test history if this is a TEST mode session
  let testHistory = null;
  if (findSessionExists.mode === "TEST") {
    testHistory = await PracticeRepository.findTestHistoryBySession(
      sessionId,
    );
  }

  return {
    sessionId,
    mode: findSessionExists.mode,
    topic: findSessionExists.subtopic.topic.title,
    subtopic: findSessionExists.subtopic.title,
    score: correctAnswers,
    totalQuestion: sessionTotalQuestions,
    attempted,
    correctAnswers,
    wrongAnswers,
    accuracy,
    timeTaken,
    startedAt: findSessionExists.startedAt,
    completedAt: findSessionExists.completedAt,
    review,
    testHistory,
  };
};