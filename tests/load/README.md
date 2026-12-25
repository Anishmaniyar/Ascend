# Load tests

Small dependency-free load tests for the running API. They use Node's built-in
`fetch` and print a JSON summary (RPS, latency percentiles, error rate).

## Files

- `load-runner.js` — shared runner.
- `health.load.js` — public health endpoints (`/health/live`, `/health/ready`).
- `authenticated-read.load.js` — authenticated reads (topics, discussions,
  leaderboard). Needs `LOAD_ACCESS_TOKEN`.

## Run

Start the stack first (`docker compose --env-file docker/.env up -d`).

Health baseline:

```bash
API_URL=http://localhost:5000 node tests/load/health.load.js
```

Authenticated reads:

```bash
API_URL=http://localhost:5000 LOAD_ACCESS_TOKEN="<access-jwt>" node tests/load/authenticated-read.load.js
```

Optional environment variables:

- `LOAD_CONCURRENCY` (default `10`)
- `LOAD_DURATION_MS` (default `10000`)
- `LOAD_MAX_ERROR_RATE` (default `0.01`; the script exits non-zero above this)
- `LOAD_MAX_P95_MS` (optional latency threshold)
