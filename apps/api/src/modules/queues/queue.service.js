import { enqueueBadgeEvaluation, enqueueSendEmail, enqueueSendNotification } from "./jobs.js";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export const enqueueBadgeEvaluation = async (req, res, next) => {
  try {
    const { userId } = req.user;
    const job = await enqueueBadgeEvaluation(userId);

    return res.status(202).json({
      success: true,
      message: "Badge evaluation job enqueued successfully",
      data: { jobId: job.id, jobName: job.name },
    });
  } catch (error) {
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

    const job = await enqueueSendEmail(to, subject, template, context || {});

    return res.status(202).json({
      success: true,
      message: "Email job enqueued successfully",
      data: { jobId: job.id, jobName: job.name },
    });
  } catch (error) {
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

    const job = await enqueueSendNotification(userId, type, data || {});

    return res.status(202).json({
      success: true,
      message: "Notification job enqueued successfully",
      data: { jobId: job.id, jobName: job.name },
    });
  } catch (error) {
    next(error);
  }
};

export const getJobStatus = async (req, res, next) => {
  try {
    const { jobId } = req.params;

    const { Queue } = await import("bullmq");

    const job = await Queue.get(jobId);

    if (!job) {
      return res.status(404).json({
        success: false,
        message: "Job not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        id: job.id,
        name: job.name,
        status: job.status,
        progress: job.progress,
        data: job.data,
        failedReason: job.failedReason,
        attemptsMade: job.attemptsMade,
        returnValue: job.returnValue,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getFailedJobs = async (req, res, next) => {
  try {
    const { Queue } = await import("bullmq");

    const failedJobs = await Queue.getFailed();

    return res.status(200).json({
      success: true,
      data: failedJobs.map((job) => ({
        id: job.id,
        name: job.name,
        failedReason: job.failedReason,
        failedAt: job.failedAt,
        attemptsMade: job.attemptsMade,
        payload: job.data,
      })),
    });
  } catch (error) {
    next(error);
  }
};