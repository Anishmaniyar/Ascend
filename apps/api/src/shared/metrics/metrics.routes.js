import { Router } from "express";
import { env } from "../../config/env.js";
import { renderMetrics, metricsContentType } from "./metrics.js";

const router = Router();

const isAuthorized = (req) => {
  if (!env.metricsToken) return true;
  const header = req.headers.authorization || "";
  const [scheme, token] = header.split(" ");
  return scheme === "Bearer" && token === env.metricsToken;
};

// GET /metrics — Prometheus scrape endpoint (text exposition format).
// Protected by METRICS_TOKEN when set; open in local dev otherwise.
router.get("/", async (req, res) => {
  if (!isAuthorized(req)) {
    return res
      .status(401)
      .json({ success: false, message: "Unauthorized" });
  }

  try {
    res.setHeader("Content-Type", metricsContentType);
    res.send(await renderMetrics());
  } catch (error) {
    res.status(500).send("# failed to render metrics\n");
  }
});

export default router;
