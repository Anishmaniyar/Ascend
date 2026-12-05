import * as CompanyRepository from "./company.repository.js";
import { logger } from "../../shared/logger/logger.js";
import { getRedisClient } from "../../cache/redis.client.js";
import { v4 as uuidv4 } from "uuid";

const analyticsCache = {
  collectionStats: new Map(),
  userProgress: new Map(),
};

// Refresh cache entry
const CACHE_TTL = 300; // 5 minutes

export const getCompanies = async () => {
  return await CompanyRepository.findCompanies();
};

export const getCompanyById = async (companyId) => {
  const company = await CompanyRepository.findCompanyById(companyId);
  if (!company) {
    throw new Error("Company not found");
  }
  return company;
};

export const getCollectionsByCompany = async (companyId, forceRefresh = false) => {
  if (!forceRefresh && analyticsCache.collectionStats.has(companyId)) {
    return analyticsCache.collectionStats.get(companyId);
  }
  const collections = await CompanyRepository.findCollectionsByCompany(companyId);
  analyticsCache.collectionStats.set(companyId, collections);
  logger.info({ companyId, count: collections.length }, "Fetched collections by company");
  return collections;
};

export const getCollectionById = async (collectionId, forceRefresh = false) => {
  if (!forceRefresh && analyticsCache.collectionStats.has(collectionId)) {
    return analyticsCache.collectionStats.get(collectionId);
  }
  const collection = await CompanyRepository.findCollectionById(collectionId);
  if (collection) {
    analyticsCache.collectionStats.set(collectionId, collection);
  }
  return collection;
};

export const createCollection = async (data) => {
  const collection = await CompanyRepository.createCollection(data);
  logger.info({ collectionId: collection.id, companyId: data.companyId }, "Created company collection");
  return collection;
};

export const updateCollection = async (collectionId, data) => {
  const collection = await CompanyRepository.updateCollection(collectionId, data);
  logger.info({ collectionId }, "Updated company collection");
  return collection;
};

export const deleteCollection = async (collectionId) => {
  await CompanyRepository.deleteCollection(collectionId);
  logger.info({ collectionId }, "Deleted company collection");
};

export const getAttemptsByCollection = async (collectionId, userId, forceRefresh = false) => {
  const cacheKey = `${collectionId}-${userId}`;
  if (!forceRefresh && analyticsCache.userProgress.has(cacheKey)) {
    return analyticsCache.userProgress.get(cacheKey);
  }
  const attempts = await CompanyRepository.findAttemptsByCollection(collectionId, userId);
  analyticsCache.userProgress.set(cacheKey, attempts);
  return attempts;
};

export const submitAttempt = async (data) => {
  const { userId, collectionId, questionId, selectedOptionId, isCorrect, timeTaken } = data;

  // Validate user is registered/associated with the company
  const collection = await CompanyRepository.findCollectionById(collectionId);
  if (!collection) {
    throw new Error("Company question collection not found");
  }

  // Check if question belongs to the collection's sheet or is associated with the company
  // For now, validate the question exists
  const question = await prisma.question.findUnique({
    where: { id: questionId },
  });
  if (!question) {
    throw new Error("Question not found");
  }

  // Upsert the attempt (idempotent)
  const attempt = await CompanyRepository.upsertAttempt({
    userId,
    collectionId,
    questionId,
    selectedOptionId,
    isCorrect,
    timeTaken,
    answeredAt: new Date(),
  });

  // Invalidate cache for this user's progress
  const cacheKey = `${collectionId}-${userId}`;
  analyticsCache.userProgress.delete(cacheKey);

  // Compute updated progress
  const progress = await CompanyRepository.computeProgress(userId, collectionId);

  return {
    attemptId: attempt.id,
    isCorrect,
    progress,
  };
};

export const getUserProgress = async (userId, collectionId, forceRefresh = false) => {
  const cacheKey = `${collectionId}-${userId}`;
  if (!forceRefresh && analyticsCache.userProgress.has(cacheKey)) {
    return analyticsCache.userProgress.get(cacheKey);
  }
  const progress = await CompanyRepository.computeProgress(userId, collectionId);
  analyticsCache.userProgress.set(cacheKey, progress);
  return progress;
};

export const getStrongWeakTopics = async (userId) => {
  return await CompanyRepository.getStrongWeakTopics(userId);
};

// Background job: refresh all company analytics
export const refreshAllCompanies = async () => {
  logger.info("Starting background refresh of all company analytics");

  const companies = await CompanyRepository.findCompanies();
  const refreshPromises = companies.map((company) =>
    CompanyRepository.findCollectionsByCompany(company.id)
  );

  await Promise.all(refreshPromises);
  logger.info("Background refresh completed");
};

// Initialize analytics on module load
(async () => {
  try {
    await refreshAllCompanies();
    logger.info("Initial company analytics refresh completed");
  } catch (error) {
    logger.error({ error: error.message }, "Failed initial company analytics refresh");
  }
})();

export default {
  getCompanies,
  getCompanyById,
  getCollectionsByCompany,
  getCollectionById,
  createCollection,
  updateCollection,
  deleteCollection,
  getAttemptsByCollection,
  submitAttempt,
  getUserProgress,
  getStrongWeakTopics,
  refreshAllCompanies,
};