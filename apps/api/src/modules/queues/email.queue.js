import { Queue } from "bullmq";
import { JOB_TYPES, QUEUE_NAMES } from "./jobs.js";
import { logger } from "../../shared/logger/logger.js";

export const emailQueue = new Queue(QUEUE_NAMES.EMAIL, {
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

emailQueue.on("failed", (job, error) => {
  logger.error(
    { jobId: job.id, jobName: job.name, errorMessage: error.message },
    `Email job failed: ${job.id}`,
  );
});

emailQueue.on("completed", (job) => {
  logger.info(
    { jobId: job.id, jobName: job.name },
    `Email job completed: ${job.id}`,
  );
});

export const enqueueSendEmail = async (to, subject, template, context) => {
  return await emailQueue.add(JOB_TYPES.SEND_EMAIL, { to, subject, template, context }, {
    jobId: `email-${Date.now()}-${Math.random().toString(36).slice(2)}`,
  });
};