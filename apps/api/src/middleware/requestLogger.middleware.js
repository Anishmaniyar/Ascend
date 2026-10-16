import { randomUUID } from "node:crypto";
import { logger } from "../shared/logger/logger.js";

export function requestLogger(req, res, next) {
  const start = Date.now();
  const requestId = randomUUID();
  if (!res.locals) res.locals = {};
  res.locals.requestId = requestId;

  if (typeof res.setHeader === "function") {
    res.setHeader("X-Request-ID", requestId);
  }

  if (typeof res.on === "function") {
    res.on("finish", () => {
    const logPayload = {
      event: "http.request.completed",
      requestId,
      method: req.method,
      path: req.path,
      originalUrl: req.originalUrl,
      statusCode: res.statusCode,
      durationMs: Date.now() - start,
    };

    if (res.statusCode >= 500) {
      logger.error(logPayload, "HTTP REQUEST FAILED");
    } else if (res.statusCode >= 400) {
      logger.warn(logPayload, "HTTP REQUEST CLIENT ERROR");
    } else {
      logger.info(logPayload, "HTTP REQUEST COMPLETED");
    }
    });
  }

  next();
}
