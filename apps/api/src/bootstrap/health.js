import healthRouter from "../shared/health/health.routes.js";

export function registerHealth(app) {
  app.use("/health", healthRouter);
}
