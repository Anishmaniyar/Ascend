import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.middleware.js";
import { requirePermission } from "../../middleware/requirePermission.middleware.js";
import validate from "../../middleware/validate.middleware.js";
import { createDiscussionValidation, updateDiscussionValidation } from "./discussion.validator.js";
import * as DiscussionController from "./discussion.controller.js";

const router = Router();

router.get(
  "/",
  authenticate,
  requirePermission("discussions:read"),
  DiscussionController.getDiscussions,
);

router.get(
  "/:id",
  authenticate,
  requirePermission("discussions:read"),
  DiscussionController.getDiscussion,
);

router.post(
  "/",
  authenticate,
  requirePermission("discussions:create"),
  validate(createDiscussionValidation),
  DiscussionController.createDiscussion,
);

router.put(
  "/:id",
  authenticate,
  requirePermission("discussions:update"),
  validate(updateDiscussionValidation),
  DiscussionController.updateDiscussion,
);

router.delete(
  "/:id",
  authenticate,
  requirePermission("discussions:delete"),
  DiscussionController.deleteDiscussion,
);

router.post(
  "/:id/comments",
  authenticate,
  requirePermission("discussions:create"),
  DiscussionController.createComment,
);

router.post(
  "/comments/:commentId/replies",
  authenticate,
  requirePermission("discussions:create"),
  DiscussionController.createReply,
);

router.post(
  "/:id/like",
  authenticate,
  requirePermission("discussions:read"),
  DiscussionController.likeDiscussion,
);

router.delete(
  "/:id/like",
  authenticate,
  requirePermission("discussions:read"),
  DiscussionController.unlikeDiscussion,
);

export default router;