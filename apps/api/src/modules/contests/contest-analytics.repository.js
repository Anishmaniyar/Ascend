import prisma from "../../db.js";

const select = {
  id: true,
  contestId: true,
  questionId: true,
  userId: true,
  isCorrect: true,
  createdAt: true,
  selectedOptionId: true,
};

export const findAttemptsByContest = async (contestId, options = {}) => {
  const { userId, skip = 0, take = 100 } = options;
  const where = { contestId };
  if (userId) {
    where.userId = userId;
  }
  return await prisma.contestAttempt.findMany({
    where,
    select,
    skip,
    take,
    orderBy: { createdAt: "desc" },
  });
};

export const findAttemptsByUserAndContest = async (userId, contestId) => {
  return await prisma.contestAttempt.findMany({
    where: { userId, contestId },
    select,
    orderBy: { createdAt: "asc" },
  });
};

export const findAttemptsByQuestion = async (questionId, options = {}) => {
  const { skip = 0, take = 100 } = options;
  return await prisma.contestAttempt.findMany({
    where: { questionId },
    select,
    skip,
    take,
    orderBy: { createdAt: "desc" },
  });
};

export const findAttemptsByTopic = async (topicId, options = {}) => {
  const { skip = 0, take = 100 } = options;
  return await prisma.$queryRaw`
    SELECT ca.id, ca.contestId, ca.questionId, ca.userId, ca.isCorrect, ca.createdAt,
           q.subtopicId, s.topicId
    FROM contest_attempts ca
    JOIN questions q ON ca.questionId = q.id
    JOIN subtopics s ON q.subtopicId = s.id
    WHERE s.topicId = ${topicId}
    ORDER BY ca.createdAt DESC
    OFFSET ${skip} ROWS FETCH NEXT ${take} ROWS ONLY
  `;
};

export const findAttemptsBySubtopic = async (subtopicId, options = {}) => {
  const { skip = 0, take = 100 } = options;
  return await prisma.$queryRaw`
    SELECT ca.id, ca.contestId, ca.questionId, ca.userId, ca.isCorrect, ca.createdAt
    FROM contest_attempts ca
    JOIN questions q ON ca.questionId = q.id
    WHERE q.subtopicId = ${subtopicId}
    ORDER BY ca.createdAt DESC
    OFFSET ${skip} ROWS FETCH NEXT ${take} ROWS ONLY
  `;
};

export const getAttemptStatsByTopic = async (topicId) => {
  const result = await prisma.$queryRaw`
    SELECT 
      s.id AS subtopicId,
      s.title AS subtopicTitle,
      COUNT(ca.id) AS totalAttempts,
      SUM(CASE WHEN ca.isCorrect THEN 1 ELSE 0 END) AS correctAttempts,
      SUM(CASE WHEN NOT ca.isCorrect THEN 1 ELSE 0 END) AS wrongAttempts,
      ROUND(
        CAST(SUM(CASE WHEN ca.isCorrect THEN 1 ELSE 0 END) AS FLOAT) / NULLIF(COUNT(ca.id), 0) * 100,
        2
      ) AS accuracy
    FROM contest_attempts ca
    JOIN questions q ON ca.questionId = q.id
    JOIN subtopics s ON q.subtopicId = s.id
    WHERE s.topicId = ${topicId}
    GROUP BY s.id, s.title
    ORDER BY accuracy DESC
  `;
};

export const getAttemptStatsBySubtopic = async (subtopicId) => {
  const result = await prisma.$queryRaw`
    SELECT 
      s.id AS subtopicId,
      s.title AS subtopicTitle,
      COUNT(ca.id) AS totalAttempts,
      SUM(CASE WHEN ca.isCorrect THEN 1 ELSE 0 END) AS correctAttempts,
      SUM(CASE WHEN NOT ca.isCorrect THEN 1 ELSE 0 END) AS wrongAttempts,
      ROUND(
        CAST(SUM(CASE WHEN ca.isCorrect THEN 1 ELSE 0 END) AS FLOAT) / NULLIF(COUNT(ca.id), 0) * 100,
        2
      ) AS accuracy,
      AVG(CAST(EXTRASSION(EPOCH FROM (ca.createdAt - q.createdAt)) AS FLOAT)) AS avgTimePerQuestion
    FROM contest_attempts ca
    JOIN questions q ON ca.questionId = q.id
    JOIN subtopics s ON q.subtopicId = s.id
    WHERE s.id = ${subtopicId}
    GROUP BY s.id, s.title
    ORDER BY accuracy DESC
  `;
};

export const getDailyActivityHeatmap = async (days = 30) => {
  const result = await prisma.$queryRaw`
    SELECT 
      DATE(ca.createdAt) AS attemptDate,
      COUNT(ca.id) AS totalAttempts,
      SUM(CASE WHEN ca.isCorrect THEN 1 ELSE 0 END) AS correctAttempts,
      ROUND(
        CAST(SUM(CASE WHEN ca.isCorrect THEN 1 ELSE 0 END) AS FLOAT) / NULLIF(COUNT(ca.id), 0) * 100,
        2
      ) AS accuracy
    FROM contest_attempts ca
    WHERE ca.createdAt >= NOW() - INTERVAL '${days} day'
    GROUP BY DATE(ca.createdAt)
    ORDER BY attemptDate DESC
  `;
};

export const getTopicPerformanceTrend = async (topicId, months = 3) => {
  const result = await prisma.$queryRaw`
    SELECT 
      DATE_TRUNC('month', ca.createdAt) AS month,
      COUNT(ca.id) AS totalAttempts,
      SUM(CASE WHEN ca.isCorrect THEN 1 ELSE 0 END) AS correctAttempts,
      ROUND(
        CAST(SUM(CASE WHEN ca.isCorrect THEN 1 ELSE 0 END) AS FLOAT) / NULLIF(COUNT(ca.id), 0) * 100,
        2
      ) AS accuracy
    FROM contest_attempts ca
    JOIN questions q ON ca.questionId = q.id
    JOIN subtopics s ON q.subtopicId = s.id
    WHERE s.topicId = ${topicId}
      AND ca.createdAt >= NOW() - INTERVAL '${months} month'
    GROUP BY DATE_TRUNC('month', ca.createdAt)
    ORDER BY month DESC
  `;
};

export const getUserProgressTrend = async (userId, months = 3) => {
  const result = await prisma.$queryRaw`
    SELECT 
      DATE_TRUNC('month', ca.createdAt) AS month,
      COUNT(ca.id) AS totalAttempts,
      SUM(CASE WHEN ca.isCorrect THEN 1 ELSE 0 END) AS correctAttempts,
      ROUND(
        CAST(SUM(CASE WHEN ca.isCorrect THEN 1 ELSE 0 END) AS FLOAT) / NULLIF(COUNT(ca.id), 0) * 100,
        2
      ) AS accuracy
    FROM contest_attempts ca
    WHERE ca.userId = ${userId}
      AND ca.createdAt >= NOW() - INTERVAL '${months} month'
    GROUP BY DATE_TRUNC('month', ca.createdAt)
    ORDER BY month DESC
  `;
};

export const getStrongWeakTopics = async (userId) => {
  const result = await prisma.$queryRaw`
    SELECT 
      s.id AS subtopicId,
      s.title AS subtopicTitle,
      t.id AS topicId,
      t.title AS topicTitle,
      COUNT(ca.id) AS totalAttempts,
      SUM(CASE WHEN ca.isCorrect THEN 1 ELSE 0 END) AS correctAttempts,
      ROUND(
        CAST(SUM(CASE WHEN ca.isCorrect THEN 1 ELSE 0 END) AS FLOAT) / NULLIF(COUNT(ca.id), 0) * 100,
        2
      ) AS accuracy
    FROM contest_attempts ca
    JOIN questions q ON ca.questionId = q.id
    JOIN subtopics s ON q.subtopicId = s.id
    JOIN topics t ON s.topicId = t.id
    WHERE ca.userId = ${userId}
    GROUP BY s.id, s.title, t.id, t.title
    HAVING COUNT(ca.id) >= 3
    ORDER BY accuracy DESC
  `;
};