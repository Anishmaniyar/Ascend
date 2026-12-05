import BullMQ from "bullmq";
import { Queue } from "bullmq";
import { badgeQueue, emailQueue, notificationQueue } from "./index.js";
import { JOB_TYPES, QUEUE_NAMES } from "./jobs.js";
import { evaluateAchievements } from "../badges/badge.service.js";
import { logger } from "../../shared/logger/logger.js";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const MAX_ATTEMPTS = 3;

const workers = {};

const createWorker = (queueName) => {
  const workerQueue = new Queue(`${queueName}-worker`, {
    connection: {
      host: process.env.REDIS_HOST || "localhost",
      port: 6379,
    },
    concurrency: 4,
    autorun: false,
  });

  workerQueue.on("failed", (job, error) => {
    logger.error(
      { jobId: job.id, errorMessage: error.message },
      `Worker failed for queue ${queueName}: ${job.id}`,
    );
  });

  return workerQueue;
};

const badgeWorker = createWorker(QUEUE_NAMES.BADGE);
const emailWorker = createWorker(QUEUE_NAMES.EMAIL);
const notificationWorker = createWorker(QUEUE_NAMES.NOTIFICATION);

workers[QUEUE_NAMES.BADGE] = badgeWorker;
workers[QUEUE_NAMES.EMAIL] = emailWorker;
workers[QUEUE_NAMES.NOTIFICATION] = notificationWorker;

badgeWorker.on("failed", (job, error) => {
  logger.error(
    { jobId: job.id, errorMessage: error.message },
    `Badge worker failed: ${job.id}`,
  );
});

emailWorker.on("failed", (job, error) => {
  logger.error(
    { jobId: job.id, errorMessage: error.message },
    `Email worker failed: ${job.id}`,
  );
});

notificationWorker.on("failed", (job, error) => {
  logger.error(
    { jobId: job.id, errorMessage: error.message },
    `Notification worker failed: ${job.id}`,
  );
});

const processWithRetry = async (job, processFn, attempt = 1) => {
  try {
    await processFn(job, attempt);
    return { success: true };
  } catch (error) {
    if (attempt >= MAX_ATTEMPTS) {
      throw error;
    }

    const baseDelay = 1000 * Math.pow(2, attempt - 1);
    const jitter = Math.random() * 1000;
    const delay = baseDelay + jitter;

    logger.warn(
      {
        jobId: job.id,
        attempt,
        errorMessage: error.message,
        delay,
      },
      `Job retrying after delay ${delay}ms`,
    );

    await new Promise((resolve) => setTimeout(resolve, delay));

    return processWithRetry(job, processFn, attempt + 1);
  }
};

const handlePermanentlyFailedJob = async (job, error) => {
  try {
    await job.moveToFailed();

    await prisma.jobFailure.create({
      data: {
        jobId: job.id,
        queue: job.opts.name,
        payload: job.data,
        errorMessage: error.message,
        failedAt: new Date(),
        retryCount: job.attemptsMade || 0,
      },
    });

    logger.warn(
      {
        jobId: job.id,
        queue: job.opts.name,
        retryCount: job.attemptsMade || 0,
        errorMessage: error.message,
      },
      `Job permanently failed and moved to failed queue: ${job.id}`,
    );
  } catch (dbError) {
    logger.error(
      {
        jobId: job.id,
        errorMessage: dbError.message,
      },
      `Failed to record permanently failed job: ${job.id}`,
    );
  }
};

const enqueueJobWithDeduplication = async (queue, jobType, data, jobIdPrefix) => {
  const existingJob = await queue.get(jobIdPrefix);

  if (existingJob && ["completed", "failed", "delayed"].includes(existingJob.status)) {
    logger.info(
      { jobId: existingJob.id, queue: queue.name },
      `Job already exists in ${existingJob.status} state, skipping enqueue`,
    );
    return existingJob;
  }

  const jobId = `${jobIdPrefix}-${Date.now()}-${Math.random().toString(36).slice(2)}`;

  return await queue.add(jobType, data, { jobId });
};

badgeWorker.process(async (job) => {
  const { userId } = job.data;

  try {
    await processWithRetry(job, async (job, attempt) => {
      const earned = await evaluateAchievements(userId);

      if (earned.length === 0) {
        logger.info(
          { jobId: job.id, userId, attempt },
          `No badges earned for user ${userId} (attempt ${attempt})`,
        );
      } else {
        logger.info(
          { jobId: job.id, userId, earned, attempt },
          `Badges earned for user ${userId}: ${earned.join(", ")}`,
        );
      }
    });

    if (job.exitStatus !== "success") {
      await handlePermanentlyFailedJob(job, new Error("Badge evaluation failed after max attempts"));
    }
  } catch (error) {
    logger.error(
      { jobId: job.id, userId, errorMessage: error.message },
      `Badge evaluation job failed: ${job.id}`,
    );
    throw error;
  }
});

emailWorker.process(async (job) => {
  const { to, subject, template, context } = job.data;

  try {
    await processWithRetry(job, async (job, attempt) => {
      if (!to || to.trim() === "") {
        throw new Error("Invalid recipient email address");
      }

      logger.info(
        { jobId: job.id, attempt, to, template },
        `Sending email (attempt ${attempt})`,
      );
    });

    if (job.exitStatus !== "success") {
      await handlePermanentlyFailedJob(job, new Error("Email sending failed after max attempts"));
    }
  } catch (error) {
    logger.error(
      { jobId: job.id, errorMessage: error.message },
      `Email job failed: ${job.id}`,
    );
    throw error;
  }
});

notificationWorker.process(async (job) => {
  const { userId, type, data } = job.data;

  try {
    await processWithRetry(job, async (job, attempt) => {
      if (!userId) {
        throw new Error("Invalid user ID for notification");
      }

      logger.info(
        { jobId: job.id, userId, type, attempt },
        `Sending notification (attempt ${attempt})`,
      );
    });

    if (job.exitStatus !== "success") {
      await handlePermanentlyFailedJob(job, new Error("Notification sending failed after max attempts"));
    }
  } catch (error) {
    logger.error(
      { jobId: job.id, errorMessage: error.message },
      `Notification job failed: ${job.id}`,
    );
    throw error;
  }
});

// Do NOT auto-run workers at module load — they are started explicitly
// via worker.run() when the worker process is launched, not when the module
// is imported. This prevents tests and other imports from triggering Redis connections.

export { badgeWorker, emailWorker, notificationWorker };