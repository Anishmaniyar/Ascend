// Read-heavy load test for authenticated content endpoints.
// Needs a valid access token for the running API:
//   LOAD_ACCESS_TOKEN=... API_URL=http://localhost:5000 node tests/load/authenticated-read.load.js
import { runLoad } from "./load-runner.js";

const token = process.env.LOAD_ACCESS_TOKEN;
if (!token) {
  console.error(
    "LOAD_ACCESS_TOKEN is required. Create a session for a test user and pass the access token.",
  );
  process.exit(1);
}

const apiUrl = (process.env.API_URL || "http://localhost:5000").replace(/\/$/, "");
const base = `${apiUrl}/api/v1`;

await runLoad({
  label: "authenticated-read",
  targets: [
    { name: "topics", url: `${base}/topic/` },
    { name: "discussions", url: `${base}/discussions?page=1&limit=20` },
    { name: "leaderboard", url: `${base}/leaderboard?period=alltime&sort=score` },
  ],
  headers: { Authorization: `Bearer ${token}` },
  concurrency: Number(process.env.LOAD_CONCURRENCY || 10),
  durationMs: Number(process.env.LOAD_DURATION_MS || 10_000),
  maxErrorRate: Number(process.env.LOAD_MAX_ERROR_RATE || 0.01),
  maxP95Ms: process.env.LOAD_MAX_P95_MS ? Number(process.env.LOAD_MAX_P95_MS) : null,
});
