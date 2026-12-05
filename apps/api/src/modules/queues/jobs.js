import { logger } from "../../shared/logger/logger.js";

export const JOB_TYPES = {
  EVALUATE_BADGE: "evaluate-badge",
  SEND_EMAIL: "send-email",
  SEND_NOTIFICATION: "send-notification",
};

export const QUEUE_NAMES = {
  BADGE: "badge-evaluation",
  EMAIL: "email-processing",
  NOTIFICATION: "notification-processing",
};

export const enqueueBadgeEvaluation = async (userId, jobId) => {
  const queue = await import("../../modules/queues/badge.queue.js");
  const jobIdentifier = jobId || `badge-${userId}-${Date.now()}`;

  const existingJob = await queue.badgeQueue.get(jobIdentifier);

  if (existingJob && [ "completed", "failed", "delayed" ].includes(existingJob.status)) {
    logger.info(
      { jobId: existingJob.id, queue: queue.badgeQueue.name },
      `Job already exists in ${existingJob.status} state, skipping enqueue`,
    );
    return existingJob;
  }

  return await queue.badgeQueue.add(JOB_TYPES.EVALUATE_BADGE, { userId }, {
    jobId: jobIdentifier,
    removeOnFail: false,
    removeOnSuccess: false,
  });
};

export const enqueueSendEmail = async (to, subject, template, context, jobId) => {
  const queue = await import("../../modules/queues/email.queue.js");
  const emailJobId = jobId || `email-${Date.now()}-${Math.random().toString(36).slice(2)}`;

  const existingJob = await queue.emailQueue.get(emailJobId);

  if (existingJob && [ "completed", "failed", "delayed" ].includes(existingJob.status)) {
    logger.info(
      { jobId: existingJob.id, queue: queue.emailQueue.name },
      `Job already exists in ${existingJob.status} state, skipping enqueue`,
    );
    return existingJob;
  }

  return await queue.emailQueue.add(JOB_TYPES.SEND_EMAIL, { to, subject, template, context }, {
    jobId: emailJobId,
    removeOnFail: false,
    removeOnSuccess: false,
  });
};

export const enqueueSendNotification = async (userId, type, data, jobId) => {
  const queue = await import("../../modules/queues/notification.queue.js");
  const notificationJobId = jobId || `notification-${userId}-${Date.now()}`;

  const existingJob = await queue.notificationQueue.get(notificationJobId);

  if (existingJob && [ "completed", "failed", "delayed" ].includes(existingJob.status)) {
    logger.info(
      { jobId: existingJob.id, queue: queue.notificationQueue.name },
      `Job already exists in ${existingJob.status} state, skipping enqueue`,
    );
    return existingJob;
  }

  return await queue.notificationQueue.add(JOB_TYPES.SEND_NOTIFICATION, { userId, type, data }, {
    jobId: notificationJobId,
    removeOnFail: false,
    removeOnSuccess: false,
  });
};