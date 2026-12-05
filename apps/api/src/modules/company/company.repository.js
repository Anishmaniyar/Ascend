import prisma from "../../db.js";

export const findCompanies = async () => {
  return await prisma.company.findMany({
    orderBy: { name: "asc" },
  });
};

export const findCompanyById = async (companyId) => {
  return await prisma.company.findUnique({
    where: { id: companyId },
  });
};

export const findCollectionById = async (collectionId) => {
  return await prisma.companyQuestionCollection.findUnique({
    where: { id: collectionId },
    include: {
      company: true,
      sheet: true,
      _count: {
        select: { companyAttempts: true },
      },
    },
  });
};

export const findCollectionsByCompany = async (companyId, options = {}) => {
  const { skip = 0, take = 100 } = options;
  return await prisma.companyQuestionCollection.findMany({
    where: { companyId },
    skip,
    take,
    include: {
      sheet: true,
      _count: {
        select: { companyAttempts: true },
      },
    },
    orderBy: { title: "asc" },
  });
};

export const createCollection = async (data) => {
  return await prisma.companyQuestionCollection.create({
    data: {
      companyId: data.companyId,
      sheetId: data.sheetId,
      title: data.title,
      description: data.description,
      difficulty: data.difficulty,
      randomizeQuestions: data.randomizeQuestions,
      timeLimitMin: data.timeLimitMin,
    },
  });
};

export const updateCollection = async (collectionId, data) => {
  return await prisma.companyQuestionCollection.update({
    where: { id: collectionId },
    data: {
      title: data.title,
      description: data.description,
      difficulty: data.difficulty,
      randomizeQuestions: data.randomizeQuestions,
      timeLimitMin: data.timeLimitMin,
    },
  });
};

export const deleteCollection = async (collectionId) => {
  return await prisma.companyQuestionCollection.delete({
    where: { id: collectionId },
  });
};

export const findAttemptsByCollection = async (collectionId, options = {}) => {
  const { userId, skip = 0, take = 100 } = options;
  const where = { collectionId };
  if (userId) {
    where.userId = userId;
  }
  return await prisma.companyAttempt.findMany({
    where,
    select: {
      id: true,
      questionId: true,
      isCorrect: true,
      timeTaken: true,
      answeredAt: true,
      selectedOption: {
        select: { id: true, text: true, isCorrect: true },
      },
    },
    skip,
    take,
    orderBy: { answeredAt: "desc" },
  });
};

export const findAttemptsByUserAndCollection = async (userId, collectionId) => {
  return await prisma.companyAttempt.findMany({
    where: { userId, collectionId },
    select: {
      id: true,
      questionId: true,
      isCorrect: true,
      timeTaken: true,
      answeredAt: true,
      selectedOption: {
        select: { id: true, text: true, isCorrect: true },
      },
    },
    orderBy: { answeredAt: "asc" },
  });
};

export const createAttempt = async (data) => {
  return await prisma.companyAttempt.create({
    data: {
      userId: data.userId,
      collectionId: data.collectionId,
      questionId: data.questionId,
      selectedOptionId: data.selectedOptionId,
      isCorrect: data.isCorrect,
      timeTaken: data.timeTaken,
      answeredAt: data.answeredAt,
    },
  });
};

export const upsertAttempt = async (data) => {
  const { userId, collectionId, questionId } = data;
  const existing = await prisma.companyAttempt.findFirst({
    where: { userId, collectionId, questionId },
  });

  if (existing) {
    return await prisma.companyAttempt.update({
      where: { id: existing.id },
      data: {
        isCorrect: data.isCorrect,
        timeTaken: data.timeTaken,
        answeredAt: data.answeredAt,
        selectedOptionId: data.selectedOptionId,
      },
    });
  }

  return await prisma.companyAttempt.create({
    data: {
      userId,
      collectionId,
      questionId,
      selectedOptionId: data.selectedOptionId,
      isCorrect: data.isCorrect,
      timeTaken: data.timeTaken,
      answeredAt: data.answeredAt,
    },
  });
};

export const computeProgress = async (userId, collectionId) => {
  const collection = await findCollectionById(collectionId);
  if (!collection) {
    throw new Error("Collection not found");
  }

  const totalQuestions = collection.sheet
    ? collection.sheet.questions.length
    : 0;

  const attempts = await prisma.companyAttempt.findMany({
    where: { userId, collectionId },
    select: { isCorrect: true },
  });

  const correctAnswers = attempts.filter((a) => a.isCorrect).length;
  const accuracy = totalQuestions > 0 ? Number(((correctAnswers / totalQuestions) * 100).toFixed(2)) : 0;

  const totalTime = attempts.reduce((sum, a) => sum + (a.timeTaken || 0), 0);

  return {
    totalQuestions,
    attemptedQuestions: attempts.length,
    correctAnswers,
    accuracy,
    timeSpentTotal: totalTime,
    averageTimePerQuestion: attempts.length > 0 ? Number((totalTime / attempts.length).toFixed(2)) : 0,
  };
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
    FROM company_attempts ca
    JOIN questions q ON ca.questionId = q.id
    JOIN subtopics s ON q.subtopicId = s.id
    JOIN topics t ON s.topicId = t.id
    WHERE ca.userId = ${userId}
    GROUP BY s.id, s.title, t.id, t.title
    HAVING COUNT(ca.id) >= 3
    ORDER BY accuracy DESC
  `;
  return result;
};