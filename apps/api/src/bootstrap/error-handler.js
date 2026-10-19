import { errorHandler } from "../middleware/error.middleware.js";

export function registerErrorHandler(app) {
  app.use(errorHandler);
}
