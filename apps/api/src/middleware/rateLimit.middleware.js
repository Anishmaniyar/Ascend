import { checkRateLimit } from "../shared/rateLimit/rateLimit.service.js";
import { logger } from "../shared/logger/logger.js";

const MINUTE = 60 * 1000;

// Per-endpoint policies. `scope: "ip"` is used for unauthenticated endpoints;
// `scope: "user"` keys by authenticated user id and falls back to IP.
export const RATE_LIMIT_POLICIES = Object.freeze({
  OAUTH_START: { name: "oauth-start", scope: "ip", limit: 30, windowMs: 5 * MINUTE },
  OAUTH_CALLBACK: { name: "oauth-callback", scope: "ip", limit: 30, windowMs: 5 * MINUTE },
  AUTH_REFRESH: { name: "auth-refresh", scope: "ip", limit: 60, windowMs: 5 * MINUTE },
  AUTH_LOGOUT: { name: "auth-logout", scope: "ip", limit: 60, windowMs: 5 * MINUTE },
  ANSWER_SUBMIT: { name: "answer-submit", scope: "user", limit: 120, windowMs: MINUTE },
  TEST_COMPLETE: { name: "test-complete", scope: "user", limit: 10, windowMs: MINUTE },
  CONTEST_ATTEMPT: { name: "contest-attempt", scope: "user", limit: 120, windowMs: MINUTE },
  CONTEST_REGISTER: { name: "contest-register", scope: "user", limit: 20, windowMs: 10 * MINUTE },
  DISCUSSION_CREATE: { name: "discussion-create", scope: "user", limit: 10, windowMs: 10 * MINUTE },
  COMMENT_CREATE: { name: "comment-create", scope: "user", limit: 30, windowMs: 10 * MINUTE },
});

const subjectFor = (req, policy) => {
  if (policy.scope === "user" && req.user?.id) return `user:${req.user.id}`;
  const ip = req.ip || req.socket?.remoteAddress || "unknown";
  return `ip:${ip}`;
};

export const rateLimit = (policy) => {
  return async (req, res, next) => {
    try {
      if (policy.limit <= 0) return next();
      const key = `ratelimit:${policy.name}:${subjectFor(req, policy)}`;
      const result = await checkRateLimit({
        key,
        limit: policy.limit,
        windowMs: policy.windowMs,
      });

      res.setHeader("X-RateLimit-Limit", String(policy.limit));
      res.setHeader("X-RateLimit-Remaining", String(result.remaining));
      res.setHeader("X-RateLimit-Reset", String(Math.ceil(result.resetAt / 1000)));

      if (!result.allowed) {
        const retryAfter = Math.max(1, Math.ceil(result.retryAfterMs / 1000));
        res.setHeader("Retry-After", String(retryAfter));
        return res.status(429).json({
          success: false,
          message: "Too many requests. Please try again later.",
          retryAfter,
        });
      }

      return next();
    } catch (error) {
      // The limiter must never break requests. Fail open on unexpected error.
      logger.warn({ error: error?.message }, "Rate limiter error; allowing request");
      return next();
    }
  };
};
