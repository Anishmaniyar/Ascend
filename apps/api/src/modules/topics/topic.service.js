import AppError from "../../utils/AppError.js";
import * as topicRepository from "./topic.repository.js";
import { withCacheAside, CACHE_KEYS, CACHE_TTL, invalidateCacheKeys, getRedisClient } from "../../cache/redis.client.js";
import { logger } from "../../shared/logger/logger.js";

// Cache-aside wrapper for all topics
export const getAllTopics = async (userId) => {
  const cacheKey = `cache:topics:all`;

  const redis = await getRedisClient();

  try {
    // Check cache first
    const cached = await redis.get(cacheKey);

    if (cached !== null) {
      const topics = JSON.parse(cached);
      return {
        data: topics,
        fromCache: true,
        hit: true,
      };
    }

    // Cache miss - execute fetch function
    const topics = await topicRepository.findAllTopics();

    // Store in cache with user-specific attempted IDs embedded
    const topicsData = topics.map((t) => ({
      id: t.id,
      title: t.title,
      description: t.description,
    }));

    await redis.set(cacheKey, JSON.stringify(topicsData), "EX", CACHE_TTL.CURRICULUM_TREE);

    return {
      data: topicsData,
      fromCache: false,
      hit: false,
    };
  } catch (error) {
    logger.warn({ error: error.message, cacheKey }, "Redis error in topics cache-aside, falling back to DB");
    const topics = await topicRepository.findAllTopics();
    return {
      data: topics.map((t) => ({
        id: t.id,
        title: t.title,
        description: t.description,
      })),
      fromCache: false,
      hit: false,
      redisError: true,
    };
  }
};

// Cache-aside for all sheets
export const getAllSheets = async (userId) => {
  const cacheKey = `cache:sheets:all:${userId}`;

  const redis = await getRedisClient();

  try {
    // Check cache first
    const cached = await redis.get(cacheKey);

    if (cached !== null) {
      const [sheets, attemptedIds] = JSON.parse(cached);
      const attempted = new Set(attemptedIds);
      return {
        data: sheets.map((sheet) => {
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
        }),
        fromCache: true,
        hit: true,
      };
    }

    // Cache miss - execute fetch function
    const [sheets, attemptedIds] = await Promise.all([
      topicRepository.findAllSheets(),
      userId ? topicRepository.findAttemptedQuestionIds(userId) : Promise.resolve([]),
    ]);
    const attempted = new Set(attemptedIds);

    const sheetsData = sheets.map((sheet) => {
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

    // Store in cache
    await redis.set(cacheKey, JSON.stringify([sheetsData, attemptedIds]), "EX", CACHE_TTL.USER_PROFILE);

    return {
      data: sheetsData,
      fromCache: false,
      hit: false,
    };
  } catch (error) {
    logger.warn({ error: error.message, cacheKey }, "Redis error in sheets cache-aside, falling back to DB");
    const [sheets, attemptedIds] = await Promise.all([
      topicRepository.findAllSheets(),
      userId ? topicRepository.findAttemptedQuestionIds(userId) : Promise.resolve([]),
    ]);
    const attempted = new Set(attemptedIds);

    const sheetsData = sheets.map((sheet) => {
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

    return {
      data: sheetsData,
      fromCache: false,
      hit: false,
      redisError: true,
    };
  }
};

// Cache-aside for sheet questions
export const getSheetQuestions = async (sheetId, userId) => {
  const cacheKey = `cache:sheet:questions:${sheetId}:${userId || "null"}`;

  const redis = await getRedisClient();

  try {
    // Check cache first
    const cached = await redis.get(cacheKey);

    if (cached !== null) {
      const { questions, attemptedIds, progress } = JSON.parse(cached);
      return {
        data: {
          id: sheetId,
          title: questions[0] ? questions[0].title : null,
          description: questions[0] ? questions[0].description : null,
          companyName: questions[0] ? questions[0].companyName : null,
          difficulty: questions[0] ? questions[0].difficulty : null,
          estimatedTime: questions[0] ? questions[0].estimatedTime : null,
          questions,
          progress,
        },
        fromCache: true,
        hit: true,
      };
    }

    // Cache miss - execute fetch function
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

    const result = {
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

    // Store in cache
    await redis.set(cacheKey, JSON.stringify([questions, attemptedIds, result.progress]), "EX", CACHE_TTL.USER_PROFILE);

    return {
      data: result,
      fromCache: false,
      hit: false,
    };
  } catch (error) {
    logger.warn({ error: error.message, cacheKey }, "Redis error in sheet questions cache-aside, falling back to DB");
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
      data: {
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
        fromCache: false,
        hit: false,
        redisError: true,
      },
    };
  }
};

// Cache-aside for subtopic by topic ID
export const getSubTopicById = async (topicId, userId) => {
  const cacheKey = `cache:subtopic:topic:${topicId}:${userId || "null"}`;

  const redis = await getRedisClient();

  try {
    // Check cache first
    const cached = await redis.get(cacheKey);

    if (cached !== null) {
      const subtopics = JSON.parse(cached);
      return {
        data: subtopics,
        fromCache: true,
        hit: true,
      };
    }

    // Cache miss - execute fetch function
    const subtopics = await topicRepository.findSubtopicById(topicId);

    const subtopicsData = subtopics.map((subtopic) => ({
      id: subtopic.id,
      title: subtopic.title,
      description: subtopic.description,
      questionCount: subtopic._count.questions,
    }));

    // Store in cache
    await redis.set(cacheKey, JSON.stringify(subtopicsData), "EX", CACHE_TTL.CURRICULUM_TREE);

    return {
      data: subtopicsData,
      fromCache: false,
      hit: false,
    };
  } catch (error) {
    logger.warn({ error: error.message, cacheKey }, "Redis error in subtopic cache-aside, falling back to DB");
    const subtopics = await topicRepository.findSubtopicById(topicId);

    const subtopicsData = subtopics.map((subtopic) => ({
      id: subtopic.id,
      title: subtopic.title,
      description: subtopic.description,
      questionCount: subtopic._count.questions,
    }));

    return {
      data: subtopicsData,
      fromCache: false,
      hit: false,
      redisError: true,
    };
  }
};

// Invalidate topic-related cache
export const invalidateTopicCache = async (userId) => {
  const redis = await getRedisClient();

  // Invalidate all topics cache
  await redis.del(`cache:topics:all`);

  // Invalidate user-specific sheets cache
  if (userId) {
    await redis.del(`cache:sheets:all:${userId}`);
  }

  // Invalidate user's attempted questions cache
  if (userId) {
    await redis.del(`cache:user:attempted:${userId}`);
  }
};