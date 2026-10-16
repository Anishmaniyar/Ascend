// Must be first: ESM hoists all imports, so dotenv has to load via a
// side-effect import to populate process.env before app/db evaluate.
import "dotenv/config";
import app from "./app.js";
import prisma from "./db.js";
import { logger } from "./shared/logger/logger.js";
import { env } from "./config/env.js";

const PORT = env.port;

async function startServer() {
  try {
    logger.info({ event: "db.connecting" }, "DB CONNECTING");
    await prisma.$connect();
    logger.info({ event: "db.connected" }, "DB CONNECTED");

    const server = app.listen(PORT, () => {
      logger.info(
        { event: "server.started", port: PORT, env: env.nodeEnv },
        "SERVER STARTED",
      );
    });

    const gracefulShutdown = async (signal) => {
      logger.info({ event: "server.stopping", signal }, "SERVER STOPPING");
      server.close(async () => {
        logger.info({ event: "server.stopped", signal }, "SERVER STOPPED");
        await prisma.$disconnect();
        logger.info({ event: "db.disconnected", signal }, "DB DISCONNECTED");
        process.exit(0);
      });
    };

    process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
    process.on("SIGINT", () => gracefulShutdown("SIGINT"));
  } catch (error) {
    logger.error(
      {
        event: "server.start_failed",
        errorMessage: error?.message,
        stack: error?.stack,
      },
      "SERVER START FAILED",
    );
    await prisma.$disconnect();
    process.exit(1);
  }
}

startServer();
