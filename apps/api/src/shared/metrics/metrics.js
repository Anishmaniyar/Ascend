import client from "@prometheus-io/client";

// Single registry for the process. Default Node.js process metrics are
// prefixed to keep them grouped and avoid name clashes.
export const registry = new client.Registry();

client.collectDefaultMetrics({ register: registry, prefix: "ascend_" });

// Bounded labels only (method, normalized route, status) — never raw URLs,
// user ids, request ids, or error strings (unbounded cardinality).
export const httpRequestsTotal = new client.Counter({
  name: "http_requests_total",
  help: "Total number of HTTP requests handled.",
  labelNames: ["method", "route", "status"],
  registers: [registry],
});

export const httpRequestDurationSeconds = new client.Histogram({
  name: "http_request_duration_seconds",
  help: "HTTP request duration in seconds.",
  labelNames: ["method", "route", "status"],
  buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5],
  registers: [registry],
});

export const metricsContentType = registry.contentType;

export const renderMetrics = () => registry.metrics();
