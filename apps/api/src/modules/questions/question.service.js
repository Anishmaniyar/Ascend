import AppError from "../../utils/AppError.js";
import * as questionRepository from "./question.repository.js";
import { withCacheAside, CACHE_KEYS, CACHE_TTL, getRedisClient } from "../../cache/redis.client.js";
import { logger } from "../../shared/logger/logger.js";

// Cache-aside for questions by subtopic ID with pagination
export const getQuestions = async (subtopicId, options = {}) => {
  const {
    difficulty,
    companyName,
    search,
    limit = 1000,
    cursor,
  } = options;

  const cacheKey = CACHE_KEYS.QUESTIONS_BY_SUBTOPIC(subtopicId, { difficulty, companyName, search, cursor });

  const redis = await getRedisClient();

  try {
    // Check cache first
    const cached = await redis.get(cacheKey);

    if (cached !== null) {
      const questions = JSON.parse(cached);
      const sanitized = (Array.isArray(questions) ? questions : []).map((q) => ({
        ...q,
        options: (q.options || []).map((o) => ({ id: o.id, text: o.text })),
      }));
      return {
        data: sanitized,
        fromCache: true,
        hit: true,
      };
    }

    // Cache miss - execute fetch function
    const { data, hasMore, nextCursor } = await questionRepository.findQuestionsBySubtopicId(
      subtopicId,
      { difficulty, companyName, search, limit, cursor }
    );

    // Store in cache (exclude options to save space, they can be fetched separately)
    const questionsData = data.map((q) => ({
      id: q.id,
      title: q.title,
      difficulty: q.difficulty,
      type: q.type,
      companyName: q.companyName,
      options: (q.options || []).map((o) => ({ id: o.id, text: o.text })),
    }));

    await redis.set(cacheKey, JSON.stringify(questionsData), "EX", CACHE_TTL.QUESTIONS_BY_SUBTOPIC);

    return {
      data: questionsData,
      fromCache: false,
      hit: false,
      hasMore,
      nextCursor,
    };
  } catch (error) {
    logger.warn({ error: error.message, cacheKey }, "Redis error in questions cache-aside, falling back to DB");
    const { data, hasMore, nextCursor } = await questionRepository.findQuestionsBySubtopicId(
      subtopicId,
      { difficulty, companyName, search, limit, cursor }
    );

    const questionsData = data.map((q) => ({
      id: q.id,
      title: q.title,
      difficulty: q.difficulty,
      type: q.type,
      companyName: q.companyName,
      options: (q.options || []).map((o) => ({ id: o.id, text: o.text })),
    }));

    return {
      data: questionsData,
      fromCache: false,
      hit: false,
      redisError: true,
      hasMore,
      nextCursor,
    };
  }
};

// Cache-aside for question details
export const getQuestionDetails = async (questionId) => {
  const cacheKey = `cache:question:detail:${questionId}`;

  const redis = await getRedisClient();

  try {
    // Check cache first
    const cached = await redis.get(cacheKey);

    if (cached !== null) {
      const question = JSON.parse(cached);
      const sanitized = question
        ? { ...question, options: (question.options || []).map((o) => ({ id: o.id, text: o.text })) }
        : question;
      if (sanitized) delete sanitized.solution;
      return {
        data: sanitized,
        fromCache: true,
        hit: true,
      };
    }

    // Cache miss - execute fetch function
    const question = await questionRepository.findQuestionDetailsById(questionId);

    if (!question) {
      return null;
    }

    const sanitized = {
      ...question,
      solution: undefined,
      options: (question.options || []).map((o) => ({ id: o.id, text: o.text })),
    };
    delete sanitized.solution;

    // Store sanitized question data in cache
    await redis.set(cacheKey, JSON.stringify(sanitized), "EX", CACHE_TTL.USER_PROFILE);

    return {
      data: sanitized,
      fromCache: false,
      hit: false,
    };
  } catch (error) {
    logger.warn({ error: error.message, cacheKey }, "Redis error in question details cache-aside, falling back to DB");
    const question = await questionRepository.findQuestionDetailsById(questionId);

    if (!question) {
      return null;
    }

    const sanitized = {
      ...question,
      options: (question.options || []).map((o) => ({ id: o.id, text: o.text })),
    };
    delete sanitized.solution;

    return {
      data: sanitized,
      fromCache: false,
      hit: false,
      redisError: true,
    };
  }
};

// Invalidate question-related cache
export const invalidateQuestionCache = async (questionId) => {
  const redis = await getRedisClient();
  await redis.del(`cache:question:detail:${questionId}`);
};