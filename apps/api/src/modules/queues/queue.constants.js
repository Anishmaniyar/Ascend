export const JOB_TYPES = Object.freeze({
  EVALUATE_BADGE: "evaluate-badge",
  SEND_EMAIL: "send-email",
  SEND_NOTIFICATION: "send-notification",
});

export const QUEUE_NAMES = Object.freeze({
  BADGE: "badge-evaluation",
  EMAIL: "email-processing",
  NOTIFICATION: "notification-processing",
});

export const MAX_ATTEMPTS = 3;

export const DEFAULT_JOB_OPTIONS = Object.freeze({
  attempts: MAX_ATTEMPTS,
  backoff: { type: "exponential", delay: 1000, jitter: 0.2 },
  removeOnComplete: { count: 100 },
  removeOnFail: { count: 500 },
});
