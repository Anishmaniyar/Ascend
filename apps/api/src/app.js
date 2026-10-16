import express from "express";
import helmet from "helmet";
import cors from "cors";
import compression from "compression";
import cookieParser from "cookie-parser";
import routes from "./routes/index.js";
import { errorHandler } from "./middleware/error.middleware.js";
import { requestLogger } from "./middleware/requestLogger.middleware.js";
import { logger } from "./shared/logger/logger.js";
import { env } from "./config/env.js";
import AppError from "./utils/AppError.js";

const app = express();

app.use(helmet());
app.use(express.json());
// Parse urlencoded request body
app.use(express.urlencoded({ extended: true }));
// Cookie Parser for handling tokens securely
app.use(cookieParser());
// Gzip compression
app.use(compression());
// Enable CORS
app.use(
  cors({
    origin: env.corsOrigin,
    credentials: true,
  }),
);

// Boundary log: every HTTP request gets method/path/status/duration/requestId.
// Controllers must NOT re-log pure reads — this already covers them.
if (env.nodeEnv !== "test") {
  app.use(requestLogger);
}

// API v1 routes entry point
app.use("/api/v1", routes);

app.use((req, res, next) => {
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

app.use(errorHandler);

export default app;
