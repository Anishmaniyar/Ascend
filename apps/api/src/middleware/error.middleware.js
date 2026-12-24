import AppError from "../utils/AppError.js";
import { logger } from "../shared/logger/logger.js";
import { env } from "../config/env.js";

// Central mapping for Prisma errors that reach the global handler. Services
// still handle the cases they care about (e.g. duplicate attempts); this is
// the safety net so unhandled check-then-write races return a sane status
// instead of a 500.
const PRISMA_ERROR_MAP = {
  P2002: { statusCode: 409, message: "Resource already exists" },
  P2003: { statusCode: 409, message: "Related resource constraint violated" },
  P2025: { statusCode: 404, message: "Resource not found" },
};

export const errorHandler = (err, req, res, next) => {
  let statusCode = err?.statusCode || err?.status;
  let message = err?.message;

  // Malformed JSON / oversized bodies from body-parser carry `status` + `type`.
  if (err?.type === "entity.parse.failed") {
    statusCode = 400;
    message = "Malformed JSON request body";
  } else if (err?.type === "entity.too.large") {
    statusCode = 413;
    message = "Request body is too large";
  }

  if (err?.name === "PrismaClientKnownRequestError" && PRISMA_ERROR_MAP[err.code]) {
    const mapped = PRISMA_ERROR_MAP[err.code];
    statusCode = mapped.statusCode;
    message = mapped.message;
  }

  // Fallback for unhandled internal programmatic errors
  if (!statusCode) {
    statusCode = 500;
    message = "Internal Server Error";
  }

  // Never leak internal details (config errors, capability names, stack-adjacent
  // messages) to clients on server errors. Full cause stays in the logs below.
  if (statusCode >= 500) {
    message = "Internal Server Error";
  }

  if (!res.locals) res.locals = {};
  res.locals.errorMessage = err.message;

  const response = {
    success: false,
    code: statusCode,
    message,
    ...(env.nodeEnv === "development" && { stack: err.stack }),
  };

  // Boundary log: 4xx = recoverable/client error (warn), 5xx = needs attention (error).
  // requestLogger already logged http.request.completed — this adds the error cause.
  const requestId = res.locals?.requestId;
  if (statusCode >= 500) {
    logger.error(
      {
        event: "http.unhandled_error",
        requestId,
        method: req.method,
        path: req.originalUrl,
        statusCode,
        errorMessage: err?.message,
        stack: err?.stack,
      },
      "HTTP UNHANDLED ERROR",
    );
  } else {
    logger.warn(
      {
        event: "http.operational_error",
        requestId,
        method: req.method,
        path: req.originalUrl,
        statusCode,
        error: err.message,
      },
      "HTTP OPERATIONAL ERROR",
    );
  }

  res.status(statusCode).send(response);
};
