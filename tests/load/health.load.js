// Baseline load test for the API health endpoints. No auth required.
// Run: API_URL=http://localhost:5000 node tests/load/health.load.js
import { runLoad } from "./load-runner.js";

const apiUrl = (process.env.API_URL || "http://localhost:5000").replace(/\/$/, "");

await runLoad({
  label: "api-health",
  targets: [
    { name: "live", url: `${apiUrl}/health/live` },
    { name: "ready", url: `${apiUrl}/health/ready` },
  ],
  concurrency: Number(process.env.LOAD_CONCURRENCY || 10),
  durationMs: Number(process.env.LOAD_DURATION_MS || 10_000),
  maxErrorRate: Number(process.env.LOAD_MAX_ERROR_RATE || 0.01),
  maxP95Ms: process.env.LOAD_MAX_P95_MS ? Number(process.env.LOAD_MAX_P95_MS) : null,
});
