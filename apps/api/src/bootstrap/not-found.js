import AppError from "../utils/AppError.js";
import { logger } from "../shared/logger/logger.js";

export function registerNotFound(app) {
  app.use((req, res) => {
    logger.warn(
      {
        event: "http.route_not_found",
        requestId: res.locals?.requestId,
        method: req.method,
        route: req.originalUrl,
      },
      "HTTP ROUTE NOT FOUND",
    );
    throw new AppError("API Route Not Found", 404);
  });
}
