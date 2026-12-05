import AppError from "../../utils/AppError.js";
import * as questionRepository from "./question.repository.js";
import { withCacheAside, CACHE_KEYS, CACHE_TTL } from "../../cache/redis.client.js";
import { logger } from "../../shared/logger/logger.js";

// Cache-aside for questions by subtopic ID
export const getQuestions = async (subtopicId) => {
  const cacheKey = CACHE_KEYS.QUESTIONS_BY_SUBTOPIC(subtopicId);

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
    const questions = await questionRepository.findQuestionsBySubtopicId(subtopicId);

    // Store in cache (exclude options to save space, they can be fetched separately)
    const questionsData = questions.map((q) => ({
      id: q.id,
      title: q.title,
      difficulty: q.difficulty,
      type: q.type,
    }));

    await redis.set(cacheKey, JSON.stringify(questionsData), "EX", CACHE_TTL.QUESTIONS_BY_SUBTOPIC);

    return {
      data: questionsData,
      fromCache: false,
      hit: false,
    };
  } catch (error) {
    logger.warn({ error: error.message, cacheKey }, "Redis error in questions cache-aside, falling back to DB");
    const questions = await questionRepository.findQuestionsBySubtopicId(subtopicId);

    const questionsData = questions.map((q) => ({
      id: q.id,
      title: q.title,
      difficulty: q.difficulty,
      type: q.type,
    }));

    return {
      data: questionsData,
      fromCache: false,
      hit: false,
      redisError: true,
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