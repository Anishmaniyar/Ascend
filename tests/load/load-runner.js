// Small dependency-free load test runner using Node's built-in fetch.
// Runs concurrent requests for a fixed duration and reports latency and errors.

const percentile = (sorted, p) => {
  if (sorted.length === 0) return 0;
  const index = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return sorted[Math.max(0, index)];
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function runLoad({
  targets,
  headers = {},
  concurrency = 10,
  durationMs = 10_000,
  timeoutMs = 5_000,
  maxErrorRate = 0.01,
  maxP95Ms = null,
  label = "load",
}) {
  if (!Array.isArray(targets) || targets.length === 0) {
    throw new Error("runLoad needs at least one target");
  }

  const normalized = targets.map((target) =>
    typeof target === "string" ? { name: target, url: target } : target,
  );

  const deadline = Date.now() + durationMs;
  const results = [];
  const statusCounts = {};
  let errors = 0;
  let requestIndex = 0;

  const worker = async () => {
    while (Date.now() < deadline) {
      const target = normalized[requestIndex % normalized.length];
      requestIndex += 1;

      const started = performance.now();
      try {
        const res = await fetch(target.url, {
          method: target.method || "GET",
          headers,
          signal: AbortSignal.timeout(timeoutMs),
        });
        // Drain body so the connection can be reused.
        await res.arrayBuffer();
        const duration = performance.now() - started;
        statusCounts[res.status] = (statusCounts[res.status] || 0) + 1;
        results.push(duration);
        if (res.status >= 500) errors += 1;
      } catch {
        errors += 1;
        results.push(performance.now() - started);
      }
    }
  };

  const startedAt = Date.now();
  await Promise.all(Array.from({ length: concurrency }, () => worker()));
  const elapsedMs = Date.now() - startedAt;

  const sorted = [...results].sort((a, b) => a - b);
  const total = results.length;
  const errorRate = total === 0 ? 1 : errors / total;
  const summary = {
    label,
    concurrency,
    durationMs: elapsedMs,
    requests: total,
    requestsPerSecond: Number((total / (elapsedMs / 1000)).toFixed(1)),
    errors,
    errorRate: Number(errorRate.toFixed(4)),
    statusCounts,
    latencyMs: {
      avg: total ? Number((sorted.reduce((a, b) => a + b, 0) / total).toFixed(1)) : 0,
      p50: Number(percentile(sorted, 50).toFixed(1)),
      p95: Number(percentile(sorted, 95).toFixed(1)),
      p99: Number(percentile(sorted, 99).toFixed(1)),
      max: total ? Number(sorted[total - 1].toFixed(1)) : 0,
    },
  };

  console.log(JSON.stringify(summary, null, 2));

  const failures = [];
  if (errorRate > maxErrorRate) {
    failures.push(`error rate ${summary.errorRate} exceeds ${maxErrorRate}`);
  }
  if (maxP95Ms !== null && summary.latencyMs.p95 > maxP95Ms) {
    failures.push(`p95 ${summary.latencyMs.p95}ms exceeds ${maxP95Ms}ms`);
  }
  if (total === 0) failures.push("no requests completed");

  if (failures.length > 0) {
    console.error(`Load check failed: ${failures.join("; ")}`);
    process.exitCode = 1;
  }
  await sleep(0);
  return summary;
}
