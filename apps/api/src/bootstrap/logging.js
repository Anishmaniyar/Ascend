import { requestLogger } from "../middleware/requestLogger.middleware.js";
import { env } from "../config/env.js";

export function registerRequestLogging(app) {
  if (env.nodeEnv !== "test") {
    app.use(requestLogger);
  }
}
