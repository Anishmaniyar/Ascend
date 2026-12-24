import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.middleware.js";
import { requirePermission } from "../../middleware/requirePermission.middleware.js";
import * as QueueService from "./queue.service.js";

const router = Router();

router.post(
  "/badge-evaluate",
  authenticate,
  requirePermission("profile:read"),
  QueueService.enqueueBadgeEvaluation,
);

router.post(
  "/send-email",
  authenticate,
  requirePermission("contests:admin"),
  QueueService.enqueueSendEmail,
);

router.post(
  "/send-notification",
  authenticate,
  requirePermission("contests:admin"),
  QueueService.enqueueSendNotification,
);

router.get(
  "/job-status/:jobId",
  authenticate,
  requirePermission("contests:admin"),
  QueueService.getJobStatus,
);

router.get(
  "/failed-jobs",
  authenticate,
  requirePermission("contests:admin"),
  QueueService.getFailedJobs,
);

router.get(
  "/health",
  authenticate,
  requirePermission("contests:admin"),
  QueueService.getQueueHealth,
);

router.post(
  "/retry-failed",
  authenticate,
  requirePermission("contests:admin"),
  QueueService.retryFailed,
);

export default router;