import { Router } from "express";
import * as QueueService from "./queue.service.js";

const router = Router();

router.post(
  "/badge-evaluate",
  QueueService.enqueueBadgeEvaluation,
);

router.post(
  "/send-email",
  QueueService.enqueueSendEmail,
);

router.post(
  "/send-notification",
  QueueService.enqueueSendNotification,
);

router.get(
  "/job-status/:jobId",
  QueueService.getJobStatus,
);

router.get(
  "/failed-jobs",
  QueueService.getFailedJobs,
);

export default router;