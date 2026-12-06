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
    limit = 20,
    cursor,
  } = options;

  const cacheKey = CACHE_KEYS.QUESTIONS_BY_SUBTOPIC(subtopicId, { difficulty, companyName, search, cursor });

  const redis = await getRedisClient();

  try {
    // Check cache first
    const cached = await redis.get(cacheKey);

    if (cached !== null) {
      const questions = JSON.parse(cached);
      return {
        data: questions,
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
      return {
        data: question,
        fromCache: true,
        hit: true,
      };
    }

    // Cache miss - execute fetch function
    const question = await questionRepository.findQuestionDetailsById(questionId);

    if (!question) {
      return null;
    }

    // Store full question data in cache (includes options and solution - for post-completion view)
    await redis.set(cacheKey, JSON.stringify(question), "EX", CACHE_TTL.USER_PROFILE);

    return {
      data: question,
      fromCache: false,
      hit: false,
    };
  } catch (error) {
    logger.warn({ error: error.message, cacheKey }, "Redis error in question details cache-aside, falling back to DB");
    const question = await questionRepository.findQuestionDetailsById(questionId);

    if (!question) {
      return null;
    }

    return {
      data: question,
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