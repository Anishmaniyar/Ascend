import { Worker, UnrecoverableError } from "bullmq";
import { getRedisConnection, isQueuesEnabled } from "./connection.js";
import { JOB_TYPES, QUEUE_NAMES } from "./queue.constants.js";
import {
  validateBadgePayload,
  validateEmailPayload,
  validateNotificationPayload,
} from "./job-payloads.js";
import { evaluateAchievements } from "../badges/badge.service.js";
import { processOutboxBatch } from "./outbox.service.js";
import { logger } from "../../shared/logger/logger.js";

const OUTBOX_POLL_MS = Number(process.env.OUTBOX_POLL_MS) || 5000;
let outboxTimer = null;

// Invalid payloads and unconfigured transports should not retry.
const validateOrFail = (validator, data) => {
  try {
    return validator(data);
  } catch (err) {
    throw new UnrecoverableError(err.message);
  }
};

const processors = {
  [QUEUE_NAMES.BADGE]: async (job) => {
    const { userId } = validateOrFail(validateBadgePayload, job.data);
    // Idempotent: evaluateAchievements relies on unique (userId, badgeId) and
    // treats duplicate inserts as already earned.
    const earned = await evaluateAchievements(userId);
    logger.info({ jobId: job.id, userId, earned }, "Badge evaluation job done");
    return { earned };
  },
  [QUEUE_NAMES.EMAIL]: async (job) => {
    validateOrFail(validateEmailPayload, job.data);
    // No email provider is configured yet. Fail permanently so the job is
    // visible instead of pretending the message was sent.
    throw new UnrecoverableError("Email transport is not configured");
  },
  [QUEUE_NAMES.NOTIFICATION]: async (job) => {
    validateOrFail(validateNotificationPayload, job.data);
    throw new UnrecoverableError("Notification delivery is not configured");
  },
};

const workers = new Map();

export const startWorkers = async () => {
  if (!isQueuesEnabled()) {
    logger.info("Background queues are disabled (QUEUES_ENABLED != true)");
    return [];
  }

  const started = [];
  for (const [name, processor] of Object.entries(processors)) {
    if (workers.has(name)) {
      started.push(workers.get(name));
      continue;
    }
    const worker = new Worker(name, processor, {
      connection: getRedisConnection(),
      concurrency: 4,
    });
    worker.on("failed", (job, error) => {
      const permanent = error?.name === "UnrecoverableError";
      logger[permanent ? "error" : "warn"](
        {
          queue: name,
          jobId: job?.id,
          jobName: job?.name,
          attemptsMade: job?.attemptsMade,
          permanent,
          errorMessage: error.message,
        },
        permanent ? "Background job failed permanently" : "Background job attempt failed",
      );
    });
    worker.on("error", (error) => {
      logger.warn({ queue: name, errorMessage: error.message }, "Worker error");
    });
    workers.set(name, worker);
    started.push(worker);
  }
  // Poll the transactional outbox for pending events. Overlapping ticks are
  // harmless because claiming is conditional per row.
  if (!outboxTimer) {
    outboxTimer = setInterval(() => {
      processOutboxBatch(20).catch((err) =>
        logger.warn({ error: err?.message }, "Outbox poll failed"),
      );
    }, OUTBOX_POLL_MS);
    if (typeof outboxTimer.unref === "function") outboxTimer.unref();
  }

  logger.info({ queues: [...workers.keys()] }, "Background workers started");
  return started;
};

export const stopWorkers = async () => {
  if (outboxTimer) {
    clearInterval(outboxTimer);
    outboxTimer = null;
  }
  const all = [...workers.values()];
  workers.clear();
  // worker.close() waits for active jobs to finish before returning.
  await Promise.all(all.map((w) => w.close().catch(() => {})));
};

export const getWorkers = () => workers;

export { JOB_TYPES, QUEUE_NAMES };
