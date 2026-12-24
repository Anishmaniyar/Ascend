import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.middleware.js";
import { requirePermission } from "../../middleware/requirePermission.middleware.js";
import validate from "../../middleware/validate.middleware.js";
import { rateLimit, RATE_LIMIT_POLICIES } from "../../middleware/rateLimit.middleware.js";
import {
  createDiscussionValidation,
  updateDiscussionValidation,
  createCommentValidation,
  createReplyValidation,
  discussionIdParamValidation,
} from "./discussion.validator.js";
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
  validate(discussionIdParamValidation),
  DiscussionController.getDiscussion,
);

router.post(
  "/",
  authenticate,
  requirePermission("discussions:create"),
  rateLimit(RATE_LIMIT_POLICIES.DISCUSSION_CREATE),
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
  validate(discussionIdParamValidation),
  DiscussionController.deleteDiscussion,
);

router.post(
  "/:id/comments",
  authenticate,
  requirePermission("discussions:create"),
  rateLimit(RATE_LIMIT_POLICIES.COMMENT_CREATE),
  validate(createCommentValidation),
  DiscussionController.createComment,
);

router.post(
  "/comments/:commentId/replies",
  authenticate,
  requirePermission("discussions:create"),
  rateLimit(RATE_LIMIT_POLICIES.COMMENT_CREATE),
  validate(createReplyValidation),
  DiscussionController.createReply,
);

router.post(
  "/:id/like",
  authenticate,
  requirePermission("discussions:read"),
  validate(discussionIdParamValidation),
  DiscussionController.likeDiscussion,
);

router.delete(
  "/:id/like",
  authenticate,
  requirePermission("discussions:read"),
  validate(discussionIdParamValidation),
  DiscussionController.unlikeDiscussion,
);

export default router;
