import AppError from "../../utils/AppError.js";
import * as topicRepository from "./topic.repository.js";
import {
  withCacheAside,
  invalidateCachePattern,
  CACHE_KEYS,
  CACHE_TTL,
  CACHE_PATTERNS,
} from "../../cache/redis.client.js";

export const getAllTopics = async (_userId) => {
  const { data } = await withCacheAside(
    CACHE_KEYS.CURRICULUM_TREE,
    () => topicRepository.findAllTopics(),
    CACHE_TTL.CURRICULUM_TREE,
  );
  return [...data].sort((a, b) => a.title.localeCompare(b.title));
};

export const getAllSheets = async (userId) => {
  const [sheets, attemptedIds] = await Promise.all([
    topicRepository.findAllSheets(),
    userId ? topicRepository.findAttemptedQuestionIds(userId) : Promise.resolve([]),
  ]);
  const attempted = new Set(attemptedIds);

  return sheets.map((sheet) => {
    const questionIds = sheet.sheetQuestions.map((sq) => sq.questionId);
    const solved = questionIds.filter((id) => attempted.has(id)).length;
    const total = sheet._count.sheetQuestions;
    return {
      id: sheet.id,
      title: sheet.title,
      description: sheet.description,
      companyName: sheet.companyName,
      difficulty: sheet.difficulty,
      estimatedTime: sheet.estimatedTime,
      questionCount: total,
      solved,
    };
  });
};

export const getSheetQuestions = async (sheetId, userId) => {
  const sheet = await topicRepository.findSheetWithQuestions(sheetId);

  if (!sheet) {
    throw new AppError("Sheet not found", 404);
  }

  const attemptedIds = userId
    ? await topicRepository.findAttemptedQuestionIds(userId)
    : [];
  const attempted = new Set(attemptedIds);
  const questions = sheet.sheetQuestions.map((sq) => sq.question);
  const solved = questions.filter((q) => attempted.has(q.id)).length;

  return {
    id: sheet.id,
    title: sheet.title,
    description: sheet.description,
    companyName: sheet.companyName,
    difficulty: sheet.difficulty,
    estimatedTime: sheet.estimatedTime,
    questions,
    progress: {
      solved,
      total: questions.length,
      percent:
        questions.length === 0
          ? 0
          : Math.round((solved / questions.length) * 100),
    },
  };
};

export const getSubTopicById = async (topicId, _userId) => {
  const { data } = await withCacheAside(
    CACHE_KEYS.SUBTOPICS_BY_TOPIC(topicId),
    () => topicRepository.findSubtopicById(topicId),
    CACHE_TTL.CURRICULUM_TREE,
  );

  return data.map((subtopic) => ({
    id: subtopic.id,
    title: subtopic.title,
    description: subtopic.description,
    questionCount: subtopic._count.questions,
    _count: { questions: subtopic._count.questions },
  }));
};

export const invalidateTopicCache = async () => {
  await invalidateCachePattern(CACHE_PATTERNS.CURRICULUM);
};