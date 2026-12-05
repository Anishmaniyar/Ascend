import { Router } from "express";
import validate from "../../middleware/validate.middleware.js";
import { authenticate } from "../../middleware/authenticate.middleware.js";
import { requirePermission } from "../../middleware/requirePermission.middleware.js";
import {
  getQuestions,
  getQuestionDetails,
  getQuestionVersionHistory,
  getCurrentQuestionVersion,
  updateQuestionWithVersioning,
} from "./question-controllers.js";
import {
  questionIdParamSchema,
  questionsQuerySchema,
} from "./question.validator.js";

const router = Router();

router.get(
  "/",
  authenticate,
  requirePermission("questions:read"),
  validate(questionsQuerySchema),
  getQuestions,
);

router.get(
  "/:questionId",
  authenticate,
  requirePermission("questions:read"),
  validate(questionIdParamSchema),
  getQuestionDetails,
);

router.get(
  "/:questionId/version-history",
  authenticate,
  requirePermission("questions:read"),
  validate(questionIdParamSchema),
  getQuestionVersionHistory,
);

router.get(
  "/:questionId/current-version",
  authenticate,
  requirePermission("questions:read"),
  validate(questionIdParamSchema),
  getCurrentQuestionVersion,
);

router.post(
  "/:questionId/update-with-version",
  authenticate,
  requirePermission("questions:update"),
  validate(questionIdParamSchema),
  updateQuestionWithVersioning,
);

export default router;