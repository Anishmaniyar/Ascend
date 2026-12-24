import "dotenv/config";
import { startWorkers, stopWorkers } from "./modules/queues/worker.js";
import { closeQueues } from "./modules/queues/queues.js";
import { logger } from "./shared/logger/logger.js";
import prisma from "./db.js";

const main = async () => {
  await startWorkers();
  logger.info("Worker process is running");

  const shutdown = async (signal) => {
    logger.info({ signal }, "Worker shutting down");
    await stopWorkers();
    await closeQueues();
    await prisma.$disconnect().catch(() => {});
    process.exit(0);
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
};

main().catch((err) => {
  logger.error({ error: err?.message }, "Worker failed to start");
  process.exit(1);
});
