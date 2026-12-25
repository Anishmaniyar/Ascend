import AppError from "../../utils/AppError.js";
import { logger } from "../../shared/logger/logger.js";
import * as AdminRepository from "./admin.repository.js";
import { invalidateCachePattern, CACHE_PATTERNS } from "../../cache/redis.client.js";

const invalidateContentCaches = async () => {
  await Promise.all([
    invalidateCachePattern(CACHE_PATTERNS.CURRICULUM),
    invalidateCachePattern(CACHE_PATTERNS.QUESTIONS),
    invalidateCachePattern(CACHE_PATTERNS.SHEETS),
  ]);
};

export const createTopicService = async (title, description) => {
  const findTopicByTitle = await AdminRepository.findTopicByTitle(title);

  if (findTopicByTitle) {
    throw new AppError("Title already exists", 409);
  }

  const createTopic = await AdminRepository.createTopic(title, description);
  logger.info({ title }, "Admin created topic");
  await invalidateContentCaches();
  return createTopic;
};

export const updateTopicService = async (id, updatedData) => {
  const existingTopic = await AdminRepository.findTopicById(id);

  if (!existingTopic) {
    throw new AppError("Topic not found", 404);
  }

  if (updatedData.title) {
    const duplicateTitle = await AdminRepository.findTopicByTitle(
      updatedData.title,
    );

    if (duplicateTitle && duplicateTitle.id !== id) {
      throw new AppError("A topic with this title already exists", 409);
    }
  }

  const updatedTopic = await AdminRepository.updateTopic(id, updatedData);
  logger.info({ topicId: id }, "Admin updated topic");
  await invalidateContentCaches();
  return updatedTopic;
};

export const deleteTopicService = async (id) => {
  const topicExists = await AdminRepository.findTopicById(id);

  if (!topicExists) {
    throw new AppError("Topic not found", 404);
  }

  const deleteTopic = await AdminRepository.deleteTopicById(id);
  logger.info({ topicId: id }, "Admin deleted topic");
  await invalidateContentCaches();
  return deleteTopic;
};

export const createSubTopicService = async (title, description, topicId) => {
  const findTopicExist = await AdminRepository.findTopicById(topicId);

  if (!findTopicExist) {
    throw new AppError("Topic not found", 404);
  }

  const findSubTopic = await AdminRepository.findSubTopicByTitleAndTopic(
    title,
    topicId,
  );

  if (findSubTopic) {
    throw new AppError("SubTopic with the same name already exists", 400);
  }

  const createSubtopic = await AdminRepository.createSubTopic(
    title,
    description,
    topicId,
  );
  logger.info({ topicId, title }, "Admin created subtopic");
  await invalidateContentCaches();
  return createSubtopic;
};

export const updateSubTopicService = async (id, updatedData) => {
  if (!updatedData || Object.keys(updatedData).length === 0) {
    throw new AppError(
      "You must provide at least one field to update (title, description, or topicId)",
      400,
    );
  }

  const existingSubTopic = await AdminRepository.findSubTopicById(id);
  if (!existingSubTopic) {
    throw new AppError("Subtopic not found", 404);
  }

  const targetTopicId = updatedData.topicId || existingSubTopic.topicId;

  if (updatedData.topicId) {
    const findTopicExists = await AdminRepository.findTopicById(
      updatedData.topicId,
    );
    if (!findTopicExists) {
      throw new AppError("Target parent topic does not exist", 404);
    }
  }

  if (updatedData.title || updatedData.topicId) {
    const activeTitle = updatedData.title || existingSubTopic.title;

    const duplicateCheck = await AdminRepository.findSubTopicByTitleAndTopic(
      activeTitle,
      targetTopicId,
    );

    if (duplicateCheck && duplicateCheck.id !== id) {
      throw new AppError(
        "A subtopic with this title already exists under this topic",
        409,
      );
    }
  }

  const updatedResult = await AdminRepository.updateSubTopic(id, updatedData);
  logger.info({ subtopicId: id }, "Admin updated subtopic");
  await invalidateContentCaches();
  return updatedResult;
};

export const deleteSubTopicService = async (id) => {
  const subtopicExists = await AdminRepository.findSubTopicById(id);

  if (!subtopicExists) {
    throw new AppError("Sub Topic not found", 404);
  }

  const deleteSubTopic = await AdminRepository.deleteSubTopicById(id);
  logger.info({ subtopicId: id }, "Admin deleted subtopic");
  await invalidateContentCaches();
  return deleteSubTopic;
};

export const createQuestionService = async (
  title,
  difficulty,
  type,
  solution,
  subtopicId,
  options,
) => {
  const subTopicExist = await AdminRepository.findSubTopicById(subtopicId);

  if (!subTopicExist) {
    throw new AppError("Sub topic not found", 404);
  }

  const correctOptionsCount = options.filter(
    (option) => option.isCorrect === true,
  ).length;

  if (correctOptionsCount === 0) {
    throw new AppError(
      "You must mark exactly one option as correct. None were selected.",
      400,
    );
  }

  if (correctOptionsCount > 1) {
    throw new AppError(
      "A question cannot have multiple correct answers. Please select only one.",
      400,
    );
  }

  const createQuestion = await AdminRepository.createQuestion(
    title,
    difficulty,
    type,
    solution,
    subtopicId,
    options,
  );
  logger.info({ subtopicId, title }, "Admin created question");
  await invalidateContentCaches();
  return createQuestion;
};

export const updateQuestionService = async (questionId, updateData) => {
  const existingQuestion =
    await AdminRepository.findQuestionWithOptions(questionId);

  if (!existingQuestion) {
    throw new AppError("Question not found", 404);
  }

  const { options, ...questionFields } = updateData;
  let optionPlan = null;

  if (options) {
    const existingOptionIds = existingQuestion.options.map((opt) => opt.id);

    for (const incomingOption of options) {
      if (incomingOption.id && !existingOptionIds.includes(incomingOption.id)) {
        throw new AppError(
          `Option ID ${incomingOption.id} does not belong to this question`,
          400,
        );
      }
    }

    // Options present before but absent from the payload are candidates for
    // removal. Refuse if any of them were already answered, because deleting
    // them would cascade-delete the users' attempts.
    const incomingIds = new Set(
      options.filter((opt) => opt.id).map((opt) => opt.id),
    );
    const deleteIds = existingOptionIds.filter((id) => !incomingIds.has(id));

    if (deleteIds.length) {
      const referencedCount =
        await AdminRepository.countAttemptsForOptions(deleteIds);

      if (referencedCount > 0) {
        throw new AppError(
          "Cannot remove option(s) that have already been used in practice attempts",
          409,
        );
      }
    }

    // Options that are not in the payload will be deleted, so they must not
    // count toward the final correct-answer check.
    const simulatedFinalOptions = existingQuestion.options.filter((opt) =>
      incomingIds.has(opt.id),
    );

    options.forEach((incomingOpt) => {
      if (incomingOpt.id) {
        const targetIndex = simulatedFinalOptions.findIndex(
          (o) => o.id === incomingOpt.id,
        );
        simulatedFinalOptions[targetIndex] = {
          ...simulatedFinalOptions[targetIndex],
          ...incomingOpt,
        };
      } else {
        simulatedFinalOptions.push(incomingOpt);
      }
    });

    const correctCount = simulatedFinalOptions.filter(
      (opt) => opt.isCorrect === true,
    ).length;
    if (correctCount === 0) {
      throw new AppError(
        "Validation failed: At least one option must be marked correct.",
        400,
      );
    }
    if (correctCount > 1) {
      throw new AppError(
        "Validation failed: A question cannot have multiple correct answers.",
        400,
      );
    }

    optionPlan = {
      updates: options
        .filter((opt) => opt.id)
        .map((opt) => ({
          where: { id: opt.id },
          data: { text: opt.text, isCorrect: opt.isCorrect },
        })),
      creates: options
        .filter((opt) => !opt.id)
        .map((opt) => ({ text: opt.text, isCorrect: opt.isCorrect })),
      deleteIds,
    };
  }

  const updatedQuestion = await AdminRepository.updateQuestion(
    questionId,
    questionFields,
    optionPlan,
  );
  logger.info({ questionId }, "Admin updated question");
  await invalidateContentCaches();
  return updatedQuestion;
};

export const deleteQuestionService = async (id) => {
  // 1. Verify that the question exists first
  const questionExists =
    await AdminRepository.findQuestionWithOptions(id);

  if (!questionExists) {
    throw new AppError("Question not found", 404);
  }

  // 2. Perform the database deletion
  const deletedQuestion = await AdminRepository.deleteQuestionById(id);
  logger.info({ questionId: id }, "Admin deleted question");
  await invalidateContentCaches();
  return deletedQuestion;
};
