import { Queue } from "bullmq";
import { JOB_TYPES, QUEUE_NAMES } from "./jobs.js";
import { logger } from "../../shared/logger/logger.js";

export const notificationQueue = new Queue(QUEUE_NAMES.NOTIFICATION, {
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

notificationQueue.on("failed", (job, error) => {
  logger.error(
    { jobId: job.id, jobName: job.name, errorMessage: error.message },
    `Notification job failed: ${job.id}`,
  );
});

notificationQueue.on("completed", (job) => {
  logger.info(
    { jobId: job.id, jobName: job.name },
    `Notification job completed: ${job.id}`,
  );
});

export const enqueueSendNotification = async (userId, type, data) => {
  return await notificationQueue.add(JOB_TYPES.SEND_NOTIFICATION, { userId, type, data }, {
    jobId: `notification-${userId}-${Date.now()}`,
  });
};