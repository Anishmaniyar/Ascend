import {
  enqueueBadgeEvaluation as enqueueBadgeEvaluationJob,
  enqueueSendEmail as enqueueSendEmailJob,
  enqueueSendNotification as enqueueSendNotificationJob,
} from "./jobs.js";
import { getQueue, getQueueMetrics, retryFailedJobs } from "./queues.js";
import { ALL_QUEUE_NAMES } from "./queues.js";
import { QueueDisabledError } from "./connection.js";
import { getOutboxStats } from "./outbox.service.js";

const ALL_QUEUES = ALL_QUEUE_NAMES;

const isDisabled = (error) => error instanceof QueueDisabledError;

export const enqueueBadgeEvaluation = async (req, res, next) => {
  try {
    const { userId } = req.user;
    const job = await enqueueBadgeEvaluationJob(userId);

    return res.status(202).json({
      success: true,
      message: "Badge evaluation job enqueued successfully",
      data: { jobId: job.id, jobName: job.name },
    });
  } catch (error) {
    if (isDisabled(error)) {
      return res.status(503).json({ success: false, message: error.message });
    }
    next(error);
  }
};

export const enqueueSendEmail = async (req, res, next) => {
  try {
    const { to, subject, template, context } = req.body;

    if (!to || !subject || !template) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields: to, subject, template",
      });
    }

    const job = await enqueueSendEmailJob(to, subject, template, context || {});

    return res.status(202).json({
      success: true,
      message: "Email job enqueued successfully",
      data: { jobId: job.id, jobName: job.name },
    });
  } catch (error) {
    if (isDisabled(error)) {
      return res.status(503).json({ success: false, message: error.message });
    }
    next(error);
  }
};

export const enqueueSendNotification = async (req, res, next) => {
  try {
    const { userId, type, data } = req.body;

    if (!userId || !type) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields: userId, type",
      });
    }

    const job = await enqueueSendNotificationJob(userId, type, data || {});

    return res.status(202).json({
      success: true,
      message: "Notification job enqueued successfully",
      data: { jobId: job.id, jobName: job.name },
    });
  } catch (error) {
    if (isDisabled(error)) {
      return res.status(503).json({ success: false, message: error.message });
    }
    next(error);
  }
};

export const getJobStatus = async (req, res, next) => {
  try {
    const { jobId } = req.params;

    let found = null;
    for (const name of ALL_QUEUES) {
      const queue = getQueue(name);
      const job = await queue.getJob(jobId);
      if (job) {
        found = job;
        break;
      }
    }

    if (!found) {
      return res.status(404).json({ success: false, message: "Job not found" });
    }

    return res.status(200).json({
      success: true,
      data: {
        id: found.id,
        name: found.name,
        status: await found.getState(),
        progress: found.progress,
        data: found.data,
        failedReason: found.failedReason,
        attemptsMade: found.attemptsMade,
        returnValue: found.returnvalue,
      },
    });
  } catch (error) {
    if (isDisabled(error)) {
      return res.status(503).json({ success: false, message: error.message });
    }
    next(error);
  }
};

export const getFailedJobs = async (req, res, next) => {
  try {
    const failedJobs = [];
    for (const name of ALL_QUEUES) {
      const queue = getQueue(name);
      const jobs = await queue.getFailed(0, 99);
      for (const job of jobs) {
        failedJobs.push({
          id: job.id,
          name: job.name,
          failedReason: job.failedReason,
          failedAt: job.finishedOn ?? null,
          attemptsMade: job.attemptsMade,
          payload: job.data,
        });
      }
    }

    return res.status(200).json({ success: true, data: failedJobs });
  } catch (error) {
    if (isDisabled(error)) {
      return res.status(503).json({ success: false, message: error.message });
    }
    next(error);
  }
};

export const getQueueHealth = async (req, res, next) => {
  try {
    const metrics = await getQueueMetrics();
    let outbox = null;
    try {
      outbox = await getOutboxStats();
    } catch {
      outbox = null;
    }
    return res.status(200).json({ success: true, data: { queues: metrics, outbox } });
  } catch (error) {
    if (isDisabled(error)) {
      return res.status(503).json({ success: false, message: error.message });
    }
    next(error);
  }
};

export const retryFailed = async (req, res, next) => {
  try {
    const { queueName, limit } = req.body || {};
    const retried = await retryFailedJobs({
      queueName,
      limit: limit ? Number(limit) : 100,
    });
    return res.status(200).json({
      success: true,
      message: "Failed jobs re-queued",
      data: retried,
    });
  } catch (error) {
    if (isDisabled(error)) {
      return res.status(503).json({ success: false, message: error.message });
    }
    next(error);
  }
};
