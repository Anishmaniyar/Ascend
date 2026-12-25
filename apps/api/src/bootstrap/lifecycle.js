import prisma from "../db.js";
import { env } from "../config/env.js";
import { logger } from "../shared/logger/logger.js";

const DEFAULT_SHUTDOWN_TIMEOUT_MS = 10_000;

export async function connectDatabase() {
  logger.info({ event: "db.connecting" }, "DB CONNECTING");
  await prisma.$connect();
  logger.info({ event: "db.connected" }, "DB CONNECTED");
}

export async function disconnectDatabase(reason = "shutdown") {
  try {
    await prisma.$disconnect();
    logger.info({ event: "db.disconnected", reason }, "DB DISCONNECTED");
  } catch (error) {
    logger.error(
      { event: "db.disconnect_failed", reason, errorMessage: error?.message },
      "DB DISCONNECT FAILED",
    );
  }
}

export function startHttpServer(app, { host, port }) {
  return new Promise((resolve, reject) => {
    const server = app.listen(port, host);
    server.once("listening", () => resolve(server));
    server.once("error", reject);
  });
}

export function createShutdownHandler({
  server,
  timeoutMs = DEFAULT_SHUTDOWN_TIMEOUT_MS,
}) {
  let shuttingDown = false;

  return async function shutdown(reason) {
    if (shuttingDown) {
      logger.warn(
        { event: "server.shutdown_forced", reason },
        "FORCED SHUTDOWN",
      );
      process.exit(1);
    }
    shuttingDown = true;

    logger.info({ event: "server.stopping", reason }, "SERVER STOPPING");

    const forceTimer = setTimeout(() => {
      logger.error(
        { event: "server.shutdown_timeout", reason, timeoutMs },
        "SHUTDOWN TIMEOUT - FORCING CONNECTIONS CLOSED",
      );
      server.closeAllConnections?.();
    }, timeoutMs);
    forceTimer.unref?.();

    try {
      await new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
        server.closeIdleConnections?.();
      });
    } catch (error) {
      logger.error(
        { event: "server.close_failed", reason, errorMessage: error?.message },
        "SERVER CLOSE FAILED",
      );
    }

    clearTimeout(forceTimer);
    logger.info({ event: "server.stopped", reason }, "SERVER STOPPED");
    await disconnectDatabase(reason);
    process.exit(0);
  };
}

export async function startServer({ createApp, host, port }) {
  try {
    await connectDatabase();

    const app = createApp();
    const server = await startHttpServer(app, { host, port });

    installLifecycleHandlers(server);

    logger.info(
      {
        event: "server.started",
        host,
        port,
        env: env.nodeEnv,
      },
      "SERVER STARTED",
    );

    return server;
  } catch (error) {
    logger.error(
      {
        event: "server.start_failed",
        errorMessage: error?.message,
        stack: error?.stack,
      },
      "SERVER START FAILED",
    );
    await disconnectDatabase("startup-failure");
    process.exit(1);
  }
}

export function installLifecycleHandlers(server) {
  const shutdown = createShutdownHandler({ server });

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));

  process.on("uncaughtException", (error) => {
    logger.error(
      {
        event: "process.uncaught_exception",
        errorMessage: error?.message,
        stack: error?.stack,
      },
      "UNCAUGHT EXCEPTION",
    );
    shutdown("uncaughtException");
  });

  process.on("unhandledRejection", (reason) => {
    logger.error(
      {
        event: "process.unhandled_rejection",
        errorMessage: reason?.message ?? String(reason),
        stack: reason?.stack,
      },
      "UNHANDLED REJECTION",
    );
  });
}
