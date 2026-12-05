import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.middleware.js";
import { requirePermission } from "../../middleware/requirePermission.middleware.js";
import validate from "../../middleware/validate.middleware.js";
import { leaderboardQuerySchema, awardXPSchema } from "./leaderboard.validator.js";
import {
  getLeaderboard,
  getUserRank,
  getTopUsers,
  awardXP,
  rebuildLeaderboards,
} from "./leaderboard.controller.js";

const router = Router();

router.get(
  "/",
  authenticate,
  requirePermission("leaderboard:read"),
  validate(leaderboardQuerySchema),
  getLeaderboard,
);

router.get(
  "/rank",
  authenticate,
  requirePermission("leaderboard:read"),
  getUserRank,
);

router.get(
  "/top",
  authenticate,
  requirePermission("leaderboard:read"),
  getTopUsers,
);

router.post(
  "/xp/award",
  authenticate,
  requirePermission("xp:award"),
  validate(awardXPSchema),
  awardXP,
);

router.post(
  "/rebuild",
  authenticate,
  requirePermission("xp:rebuild"),
  rebuildLeaderboards,
);

export default router;
