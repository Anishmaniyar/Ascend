import { Router } from "express";
import {
  getCurrentUser,
  login,
  logout,
  refresh,
  register,
} from "./auth.controllers.js";
import { authenticate } from "../../middleware/authenticate.middleware.js";
import { rateLimit, RATE_LIMIT_POLICIES } from "../../middleware/rateLimit.middleware.js";
import validate from "../../middleware/validate.middleware.js";
import { loginSchema, registerSchema } from "./auth.validation.js";

const router = Router();

router.post(
  "/register",
  rateLimit(RATE_LIMIT_POLICIES.AUTH_REGISTER || RATE_LIMIT_POLICIES.AUTH_LOGIN),
  validate(registerSchema),
  register,
);

router.post(
  "/login",
  rateLimit(RATE_LIMIT_POLICIES.AUTH_LOGIN),
  validate(loginSchema),
  login,
);

router.post("/refresh", rateLimit(RATE_LIMIT_POLICIES.AUTH_REFRESH), refresh);

router.post("/logout", rateLimit(RATE_LIMIT_POLICIES.AUTH_LOGOUT), logout);

router.get("/me", authenticate, getCurrentUser);

export default router;