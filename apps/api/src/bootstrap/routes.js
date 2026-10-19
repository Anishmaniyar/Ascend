import routes from "../routes/index.js";

export function registerRoutes(app) {
  app.use("/api/v1", routes);
}
