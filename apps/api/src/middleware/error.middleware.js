import AppError from "../utils/AppError.js";
import { logger } from "../shared/logger/logger.js";
import { env } from "../config/env.js";

export const errorHandler = (err, req, res, next) => {
  let { statusCode, message } = err;

  // Fallback for unhandled internal programmatic errors
  if (!statusCode) {
    statusCode = 500;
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
