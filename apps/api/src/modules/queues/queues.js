import { Queue } from "bullmq";
import {
  getRedisConnection,
  isQueuesEnabled,
  QueueDisabledError,
} from "./connection.js";
import { DEFAULT_JOB_OPTIONS, QUEUE_NAMES } from "./queue.constants.js";
import { logger } from "../../shared/logger/logger.js";

const queues = new Map();

export const getQueue = (name) => {
  if (!isQueuesEnabled()) throw new QueueDisabledError();
  if (queues.has(name)) return queues.get(name);

  const queue = new Queue(name, {
    connection: getRedisConnection(),
    defaultJobOptions: DEFAULT_JOB_OPTIONS,
  });

  queue.on("failed", (job, error) => {
    logger.error(
      { jobId: job?.id, jobName: job?.name, errorMessage: error.message },
      "Background job failed",
    );
  });
  queue.on("error", (error) => {
    logger.warn({ queue: name, errorMessage: error.message }, "Queue error");
  });

  queues.set(name, queue);
  return queue;
};

export const ALL_QUEUE_NAMES = [
  QUEUE_NAMES.BADGE,
  QUEUE_NAMES.EMAIL,
  QUEUE_NAMES.NOTIFICATION,
];

// Queue depth and outcome counters for monitoring.
export const getQueueMetrics = async () => {
  const result = {};
  for (const name of ALL_QUEUE_NAMES) {
    const queue = getQueue(name);
    const [waiting, active, delayed, completed, failed] = await Promise.all([
      queue.getWaitingCount(),
      queue.getActiveCount(),
      queue.getDelayedCount(),
      queue.getCompletedCount(),
      queue.getFailedCount(),
    ]);
    result[name] = { waiting, active, delayed, completed, failed };
  }
  return result;
};

// Retry failed jobs (default: every queue, up to `limit` jobs per queue).
export const retryFailedJobs = async ({ queueName, limit = 100 } = {}) => {
  const names = queueName ? [queueName] : ALL_QUEUE_NAMES;
  const retried = {};
  for (const name of names) {
    const queue = getQueue(name);
    const failed = await queue.getFailed(0, Math.max(0, limit - 1));
    let count = 0;
    for (const job of failed) {
      await job.retry();
      count++;
    }
    retried[name] = count;
  }
  return retried;
};

export const closeQueues = async () => {
  const all = [...queues.values()];
  queues.clear();
  await Promise.all(all.map((q) => q.close().catch(() => {})));
};
