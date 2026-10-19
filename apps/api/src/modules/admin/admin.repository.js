import prisma from "../../db.js";

export const findTopicByTitle = (title) => {
  return prisma.topic.findFirst({
    where: {
      title,
    },
    select: {
      id: true,
      title: true,
      description: true,
    },
  });
};

export const createTopic = (title, description) => {
  return prisma.topic.create({
    data: {
      title,
      description,
    },
  });
};

export const findTopicById = (topicId) => {
  return prisma.topic.findUnique({
    where: {
      id: topicId,
    },
    select: {
      id: true,
    },
  });
};

export const updateTopic = (topicId, updateData) => {
  return prisma.topic.update({
    where: {
      id: topicId,
    },
    data: {
      title: updateData.title,
      description: updateData.description,
    },
  });
};

export const deleteTopicById = (topicId) => {
  return prisma.topic.delete({
    where: {
      id: topicId,
    },
  });
};

export const findSubTopicByTitleAndTopic = (title, topicId) => {
  return prisma.subtopic.findFirst({
    where: {
      topicId,
      title,
    },
    select: {
      id: true,
      title: true,
      topicId: true,
    },
  });
};

export const createSubTopic = (title, description, topicId) => {
  return prisma.subtopic.create({
    data: {
      title,
      description,
      topicId,
    },
  });
};

export const findSubTopicById = (subtopicId) => {
  return prisma.subtopic.findUnique({
    where: {
      id: subtopicId,
    },
    select: {
      id: true,
      title: true,
      topicId: true,
    },
  });
};

export const updateSubTopic = (subtopicId, updateData) => {
  return prisma.subtopic.update({
    where: {
      id: subtopicId,
    },
    data: updateData,
  });
};

export const deleteSubTopicById = (subtopicId) => {
  return prisma.subtopic.delete({
    where: {
      id: subtopicId,
    },
  });
};

export const createQuestion = (
  title,
  difficulty,
  type,
  solution,
  subtopicId,
  options,
) => {
  return prisma.question.create({
    data: {
      title,
      difficulty,
      type,
      solution,
      subtopicId,
      options: {
        createMany: {
          data: options,
        },
      },
    },

    include: {
      options: true,
    },
  });
};

export const findQuestionWithOptions = (id) => {
  return prisma.question.findUnique({
    where: { id },
    include: { options: true },
  });
};

// How many stored attempts reference any of these option ids. Used to guard
// against removing an option that a user already answered (Attempt.selectedOption
// is onDelete: Cascade, so a delete would silently destroy practice history).
export const countAttemptsForOptions = (optionIds) => {
  return prisma.attempt.count({
    where: { selectedOptionId: { in: optionIds } },
  });
};

// Applies a question update atomically. `optionPlan` (optional) is a precomputed
// diff: update existing options in place, create new ones, and delete only the
// options the service has verified are unreferenced by any attempt. Keeping the
// nested write in a single `question.update` keeps the whole edit atomic and,
// crucially, preserves the ids of options that attempts point at.
export const updateQuestion = (questionId, questionFields, optionPlan) => {
  const data = { ...questionFields };

  if (optionPlan) {
    const options = {};
    if (optionPlan.updates.length) options.update = optionPlan.updates;
    if (optionPlan.creates.length) options.create = optionPlan.creates;
    if (optionPlan.deleteIds.length) {
      options.deleteMany = { id: { in: optionPlan.deleteIds } };
    }
    if (Object.keys(options).length) data.options = options;
  }

  return prisma.question.update({
    where: { id: questionId },
    data,
    include: { options: true },
  });
};

// Deletion engine
export const deleteQuestionById = (id) => {
  return prisma.question.delete({
    where: { id },
  });
};
