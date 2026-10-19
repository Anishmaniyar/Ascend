import { Router } from "express";
import prisma from "../../db.js";
import { logger } from "../logger/logger.js";

// Liveness/readiness split:
//   /health/live  -> the process is up. No dependency checks (a DB outage must
//                    not make the orchestrator kill an otherwise healthy process).
//   /health/ready -> the app can serve traffic; includes a lightweight DB ping.
const router = Router();

router.get("/live", (req, res) => {
  res.status(200).json({ status: "ok", uptime: process.uptime() });
});

router.get("/ready", async (req, res) => {
  const checks = { database: "up" };

  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch (error) {
    checks.database = "down";
    logger.error(
      {
        event: "health.readiness_failed",
        errorMessage: error?.message,
      },
      "READINESS CHECK FAILED",
    );
    return res.status(503).json({ status: "unavailable", checks });
  }

  return res.status(200).json({ status: "ok", checks });
});

export default router;
