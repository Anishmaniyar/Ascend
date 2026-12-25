import * as questionRepository from "./question.repository.js";
import {
  withCacheAside,
  invalidateCachePattern,
  CACHE_KEYS,
  CACHE_TTL,
  CACHE_PATTERNS,
} from "../../cache/redis.client.js";

const sanitizeList = (rows = []) =>
  rows.map((q) => ({
    id: q.id,
    title: q.title,
    difficulty: q.difficulty,
    type: q.type,
    companyName: q.companyName,
    options: (q.options || []).map((o) => ({ id: o.id, text: o.text })),
  }));

const sanitizeDetail = (question) => {
  if (!question) return null;
  const { solution, ...rest } = question;
  return {
    ...rest,
    options: (question.options || []).map((o) => ({ id: o.id, text: o.text })),
  };
};

// Cache-aside for questions by subtopic ID with pagination.
export const getQuestions = async (subtopicId, options = {}) => {
  const {
    difficulty,
    companyName,
    search,
    limit = 1000,
    cursor,
    sortBy,
    sortOrder,
  } = options;

  const cacheKey = CACHE_KEYS.QUESTIONS_BY_SUBTOPIC(subtopicId, {
    difficulty,
    companyName,
    search,
    cursor,
    limit,
    sortBy,
    sortOrder,
  });

  const { data } = await withCacheAside(
    cacheKey,
    async () => {
      const { data: rows, hasMore, nextCursor } =
        await questionRepository.findQuestionsBySubtopicId(subtopicId, {
          difficulty,
          companyName,
          search,
          limit,
          cursor,
          sortBy,
          sortOrder,
        });
      return {
        questions: sanitizeList(rows),
        hasMore: hasMore ?? false,
        nextCursor: nextCursor ?? null,
      };
    },
    CACHE_TTL.QUESTIONS_BY_SUBTOPIC,
  );

  return {
    data: data.questions,
    hasMore: data.hasMore,
    nextCursor: data.nextCursor,
    fromCache: false,
  };
};

// Cache-aside for question details (never exposes the solution).
export const getQuestionDetails = async (questionId) => {
  const cacheKey = CACHE_KEYS.QUESTION_DETAIL(questionId);

  const { data } = await withCacheAside(
    cacheKey,
    async () => sanitizeDetail(await questionRepository.findQuestionDetailsById(questionId)),
    CACHE_TTL.QUESTION_DETAIL,
  );

  if (!data) return null;
  return { data };
};

// Invalidate all question-related cache entries.
export const invalidateQuestionCache = async (questionId) => {
  if (questionId) {
    await invalidateCachePattern(`${CACHE_KEYS.QUESTION_DETAIL(questionId)}*`);
  }
  await invalidateCachePattern(CACHE_PATTERNS.QUESTIONS);
};
