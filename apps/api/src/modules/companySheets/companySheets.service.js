import AppError from "../../utils/AppError.js";
import { logger } from "../../shared/logger/logger.js";
import * as SheetRepository from "./companySheets.repository.js";
import { invalidateCachePattern, CACHE_PATTERNS } from "../../cache/redis.client.js";

export const createSheetService = async (data) => {
  const {
    title,
    description,
    companyName,
    difficulty,
    estimatedTime,
    questionIds,
  } = data;

  if (!questionIds || questionIds.length === 0) {
    throw new AppError("Please provide at least one question.", 400);
  }

  const uniqueQuestionIds = [...new Set(questionIds)];

  if (uniqueQuestionIds.length !== questionIds.length) {
    throw new AppError("Duplicate question IDs are not allowed.", 400);
  }

  const questions = await SheetRepository.findQuestionsByIds(uniqueQuestionIds);

  if (questions.length !== uniqueQuestionIds.length) {
    throw new AppError("One or more questions do not exist.", 404);
  }

  const created = await SheetRepository.createSheet(
    {
      title,
      description,
      companyName,
      difficulty,
      estimatedTime,
    },
    uniqueQuestionIds,
  );
  logger.info({ title, companyName }, "Admin created company sheet");
  await invalidateCachePattern(CACHE_PATTERNS.SHEETS);
  return created;
};

export const updateSheetService = async (sheetId, data) => {
  const existingSheet = await SheetRepository.findSheetById(sheetId);

  if (!existingSheet) {
    throw new AppError("Sheet not found.", 404);
  }

  if (data.questionIds) {
    const uniqueQuestionIds = [...new Set(data.questionIds)];

    if (uniqueQuestionIds.length !== data.questionIds.length) {
      throw new AppError("Duplicate question IDs are not allowed.", 400);
    }

    const questions =
      await SheetRepository.findQuestionsByIds(uniqueQuestionIds);

    if (questions.length !== uniqueQuestionIds.length) {
      throw new AppError("One or more questions do not exist.", 404);
    }

    data.questionIds = uniqueQuestionIds;
  }

  const updated = await SheetRepository.updateSheet(sheetId, data);
  logger.info({ sheetId }, "Admin updated company sheet");
  await invalidateCachePattern(CACHE_PATTERNS.SHEETS);
  return updated;
};

export const deleteSheetService = async (sheetId) => {
  const existingSheet = await SheetRepository.findSheetById(sheetId);

  if (!existingSheet) {
    throw new AppError("Sheet not found.", 404);
  }

  const deletedSheet = await SheetRepository.deleteSheet(sheetId);
  logger.info({ sheetId }, "Admin deleted company sheet");
  await invalidateCachePattern(CACHE_PATTERNS.SHEETS);
  return deletedSheet;
};
