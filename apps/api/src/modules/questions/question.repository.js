import prisma from "../../db.js";

export const findQuestions = async (options = {}) => {
  const {
    subtopicId,
    topicId,
    difficulty,
    companyName,
    search,
    cursor,
    limit = 20,
    sortBy = "createdAt",
    sortOrder = "desc",
  } = options;

  const where = {};

  if (subtopicId) {
    where.subtopicId = subtopicId;
  }

  if (topicId) {
    where.subtopic = { topicId };
  }

  if (difficulty) {
    where.difficulty = difficulty;
  }

  if (companyName) {
    where.companyName = companyName;
  }

  if (search) {
    where.title = { contains: search, mode: "insensitive" };
  }

  // Cursor-based pagination for stable ordering
  if (cursor) {
    const cursorDate = new Date(cursor);
    if (sortOrder === "desc") {
      where.createdAt = { lt: cursorDate };
    } else {
      where.createdAt = { gt: cursorDate };
    }
  }

  const orderBy = {};
  orderBy[sortBy] = sortOrder;

  const questions = await prisma.question.findMany({
    where,
    orderBy,
    take: limit + 1,
    select: {
      id: true,
      title: true,
      difficulty: true,
      type: true,
      companyName: true,
      createdAt: true,
      subtopic: {
        select: {
          id: true,
          title: true,
          topic: {
            select: {
              id: true,
              title: true,
            },
          },
        },
      },
    },
  });

  const hasMore = questions.length > limit;
  const data = hasMore ? questions.slice(0, -1) : questions;

  const nextCursor = hasMore
    ? data[data.length - 1].createdAt.toISOString()
    : null;

  return {
    data,
    hasMore,
    nextCursor,
  };
};

export const findQuestionDetailsById = async (questionId) => {
  return await prisma.question.findUnique({
    where: { id: questionId },
    select: {
      id: true,
      title: true,
      difficulty: true,
      type: true,
      solution: true,
      companyName: true,
      subtopicId: true,
      subtopic: {
        select: {
          id: true,
          title: true,
          topic: { select: { id: true, title: true } },
        },
      },
      options: { select: { id: true, text: true, isCorrect: true } },
      createdAt: true,
      updatedAt: true,
    },
  });
};

export const findQuestionsBySubtopicId = async (subtopicId, options = {}) => {
  const {
    difficulty,
    companyName,
    search,
    cursor,
    limit = 20,
    sortBy = "createdAt",
    sortOrder = "desc",
  } = options;

  const where = {
    subtopicId,
  };

  if (difficulty) {
    where.difficulty = difficulty;
  }

  if (companyName) {
    where.companyName = companyName;
  }

  if (search) {
    where.title = { contains: search, mode: "insensitive" };
  }

  if (cursor) {
    const cursorDate = new Date(cursor);
    if (Number.isNaN(cursorDate.getTime())) {
      throw new Error("Invalid cursor");
    }
    where.createdAt = sortOrder === "desc" ? { lt: cursorDate } : { gt: cursorDate };
  }

  const orderBy = {};
  orderBy[sortBy] = sortOrder;

  const questions = await prisma.question.findMany({
    where,
    orderBy,
    take: limit + 1,
    select: {
      id: true,
      title: true,
      difficulty: true,
      type: true,
      companyName: true,
      createdAt: true,
      options: { select: { id: true, text: true, isCorrect: true } },
    },
  });

  const hasMore = questions.length > limit;
  const data = hasMore ? questions.slice(0, -1) : questions;

  const nextCursor = hasMore ? data[data.length - 1].createdAt.toISOString() : null;

  return {
    data,
    hasMore,
    nextCursor,
  };
};

export const countQuestionsByFilter = async (options = {}) => {
  const {
    subtopicId,
    topicId,
    difficulty,
    companyName,
    search,
  } = options;

  const where = {};

  if (subtopicId) {
    where.subtopicId = subtopicId;
  }

  if (topicId) {
    where.subtopic = { topicId };
  }

  if (difficulty) {
    where.difficulty = difficulty;
  }

  if (companyName) {
    where.companyName = companyName;
  }

  if (search) {
    where.title = { contains: search, mode: "insensitive" };
  }

  return await prisma.question.count({ where });
};