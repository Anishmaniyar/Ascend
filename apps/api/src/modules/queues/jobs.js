import { getQueue } from "./queues.js";
import { JOB_TYPES, QUEUE_NAMES } from "./queue.constants.js";

const uid = () => Math.random().toString(36).slice(2);

export const enqueueBadgeEvaluation = async (userId, jobId) => {
  const queue = getQueue(QUEUE_NAMES.BADGE);
  const id = jobId || `badge-${userId}-${Date.now()}-${uid()}`;
  return await queue.add(JOB_TYPES.EVALUATE_BADGE, { userId }, { jobId: id });
};

export const enqueueSendEmail = async (to, subject, template, context, jobId) => {
  const queue = getQueue(QUEUE_NAMES.EMAIL);
  const id = jobId || `email-${Date.now()}-${uid()}`;
  return await queue.add(
    JOB_TYPES.SEND_EMAIL,
    { to, subject, template, context },
    { jobId: id },
  );
};

export const enqueueSendNotification = async (userId, type, data, jobId) => {
  const queue = getQueue(QUEUE_NAMES.NOTIFICATION);
  const id = jobId || `notification-${userId}-${Date.now()}-${uid()}`;
  return await queue.add(
    JOB_TYPES.SEND_NOTIFICATION,
    { userId, type, data },
    { jobId: id },
  );
};

export { JOB_TYPES, QUEUE_NAMES };
