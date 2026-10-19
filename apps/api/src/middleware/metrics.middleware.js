import {
  httpRequestsTotal,
  httpRequestDurationSeconds,
} from "../shared/metrics/metrics.js";

// Use the matched route template (e.g. /api/v1/practice-session/:id) rather
// than the raw URL so label cardinality stays bounded. Unmatched requests are
// grouped under a single value.
const resolveRouteLabel = (req) => {
  if (req.route && req.route.path) {
    return `${req.baseUrl || ""}${req.route.path}` || "/";
  }
  return "unmatched";
};

export const metricsMiddleware = (req, res, next) => {
  // Never count the scrape endpoint in its own HTTP metrics.
  if (req.path === "/metrics" || req.path === "/metrics/") {
    return next();
  }

  const start = process.hrtime.bigint();

  res.on("finish", () => {
    const labels = {
      method: req.method,
      route: resolveRouteLabel(req),
      status: String(res.statusCode),
    };
    const durationSeconds = Number(process.hrtime.bigint() - start) / 1e9;

    httpRequestsTotal.inc(labels);
    httpRequestDurationSeconds.observe(labels, durationSeconds);
  });

  next();
};
