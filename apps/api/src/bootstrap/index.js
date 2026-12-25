import { registerHelmet } from "./helmet.js";
import { registerCors } from "./cors.js";
import { registerRequestLogging } from "./logging.js";
import { registerParsers } from "./parsers.js";
import { registerMetrics } from "./metrics.js";
import { registerHealth } from "./health.js";
import { registerSwagger } from "./swagger.js";
import { registerRoutes } from "./routes.js";
import { registerNotFound } from "./not-found.js";
import { registerErrorHandler } from "./error-handler.js";

export function registerBootstrap(app) {
  registerHelmet(app);
  registerCors(app);
  registerRequestLogging(app);
  registerParsers(app);
  registerMetrics(app);
  registerHealth(app);
  registerSwagger(app);
  registerRoutes(app);
  registerNotFound(app);
  registerErrorHandler(app);
}
