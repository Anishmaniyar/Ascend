import { metricsMiddleware } from "../middleware/metrics.middleware.js";
import metricsRouter from "../shared/metrics/metrics.routes.js";
import { env } from "../config/env.js";

export function registerMetrics(app) {
  if (!env.metricsEnabled) return;

  app.use(metricsMiddleware);
  app.use("/metrics", metricsRouter);
}
