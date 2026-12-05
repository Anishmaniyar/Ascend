import { Queue } from "bullmq";
import { JOB_TYPES, QUEUE_NAMES } from "./jobs.js";
import { logger } from "../../shared/logger/logger.js";

export const badgeQueue = new Queue(QUEUE_NAMES.BADGE, {
  connection: { host: process.env.REDIS_HOST || "localhost", port: 6379 },
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: "exponential",
      delay: 1000,
    },
    removeOnFail: false,
    removeOnSuccess: false,
    timeout: 30000,
  },
});

badgeQueue.on("failed", (job, error) => {
  logger.error(
    { jobId: job.id, jobName: job.name, errorMessage: error.message },
    `Badge job failed: ${job.id}`,
  );
});

badgeQueue.on("completed", (job) => {
  logger.info(
    { jobId: job.id, jobName: job.name },
    `Badge job completed: ${job.id}`,
  );
});

export const enqueueBadgeEvaluation = async (userId) => {
  return await badgeQueue.add(JOB_TYPES.EVALUATE_BADGE, { userId }, {
    jobId: `badge-${userId}-${Date.now()}`,
  });
};