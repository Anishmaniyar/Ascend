# Version 2 — Architecture and Deployment

## Runtime topology

Ascend is a modular monolith with two backend processes from one codebase plus a separate frontend:

- **API process** (`apps/api/src/server.js`): serves HTTP traffic, commits business state, exposes health and metrics.
- **Worker process** (`apps/api/src/worker.js`): processes BullMQ jobs and polls the transactional outbox.
- **Web process** (`apps/web`): Next.js 15 App Router frontend; browser code calls the Express API directly.

External dependencies: PostgreSQL 16 (source of truth) and Redis 7 (cache-aside and BullMQ transport). Monitoring uses Prometheus and Grafana in the local stack.

## Request flow

1. Browser calls the Next.js app; client code calls the Express API under `/api/v1`.
2. Login issues a short-lived JWT access token and sets a hashed opaque refresh token in an HTTP-only cookie.
3. Protected routes authenticate the JWT and check role permissions.
4. Feature modules validate input, enforce business rules in services, and access PostgreSQL through Prisma repositories.
5. Read-heavy curriculum and leaderboard responses use Redis cache-aside.
6. XP awards commit the user update, ledger row, and outbox event in one database transaction; Redis leaderboard updates are applied as a projection and retried by the worker on failure.

## Environments

| Environment | Database | Driver | Notes |
|---|---|---|---|
| Local development | Docker Postgres on `127.0.0.1:5433` | `pg` | Schema synced with `db push`; authorization seeded. |
| CI | Service Postgres on port 5432 | `pg` | Migrations applied with `prisma migrate deploy`; isolated database. |
| Production | Neon PostgreSQL | `neon` (default) or `pg` | Migrations only; no `db push`. Requires credentials outside the repo. |

`DB_DRIVER` selects the Prisma adapter. `DATABASE_URL` and `DIRECT_URL` are never logged or committed.

## Configuration

Environment parsing is centralized in `apps/api/src/config/env.js` with Zod validation and production safety checks for JWT secrets and CORS. Key variables:

- `NODE_ENV`, `LOG_LEVEL`, `HOST`, `PORT`
- `DB_DRIVER`, `DATABASE_URL`, `DIRECT_URL`
- `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `JWT_ACCESS_EXPIRES_IN`, `JWT_REFRESH_EXPIRES_IN`
- `FRONTEND_URL`, `CORS_ORIGIN`
- `METRICS_TOKEN`
- `REDIS_URL`, `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD`
- `QUEUES_ENABLED`

Production rejects wildcard CORS with credentials and requires JWT secrets. Google/OAuth variables are not used because OAuth is not implemented.

## Database and migrations

- 31 application models in `apps/api/prisma/schema.prisma` with UUID primary keys and snake_case table mappings.
- Committed migrations under `apps/api/prisma/migrations/` are the production path (`prisma migrate deploy`).
- Local development may use `db push` only for disposable data.
- The `20261225000000_add_password_auth` migration adds `users.password_hash`, required for email/password login.
- Production Dockerfile and compose overlay run `prisma migrate deploy` before starting the API and exit on failure instead of serving against a stale schema.

## Queues and background processing

- BullMQ jobs: badge evaluation, email, notification.
- Queue support is opt-in via `QUEUES_ENABLED`; when disabled, enqueue operations fail fast with `QueueDisabledError`.
- Transactional outbox: XP awards write an `OutboxEvent` in the same transaction; the worker polls and processes events with conditional claiming and leases.
- Worker recovery uses bounded retries and backoff. Multiple workers do not process the same event because claiming is conditional per row.

## Caching

- Redis cache-aside for curriculum trees, subtopic lists, sheets, and leaderboard aggregates.
- Versioned cache keys with TTL; database remains the source of truth.
- Cache failures degrade to fetching from the database.
- Redis leaderboard projections are rebuildable from PostgreSQL via the rebuild endpoint.

## Observability

- Structured Pino logging with redaction of password, token, cookie, authorization, email, and secret-like fields.
- Health endpoints: `/health/live` (process liveness) and `/health/ready` (includes database check).
- Prometheus metrics at `/metrics` with optional bearer token protection.
- Grafana dashboards in the local stack.
- No centralized log aggregation or distributed tracing is implemented.

## Deployment

- **Local:** `docker compose --env-file docker/.env up -d --build` starts Postgres, Redis, API, worker, web, Prometheus, and Grafana. Development API runs `db push`, seeds authorization data, then starts.
- **Production overlay** (`compose.prod.yaml`): removes exposed database/cache ports, runs migrations, seeds authorization data, serves only the web port. Expects secrets via `docker/.env.prod`.
- **Hosted:** API on Render, web on Vercel. `render.yaml` and `.github/workflows/cd.yml` describe deploy hooks and health checks. Automatic CD is outside the current stabilization scope.
- **Swagger UI:** served at `/api-docs` with the spec at `/api-docs.json`. OpenAPI file at `swagger/openapi.yaml` with a bundled copy in `apps/api/swagger/`.

## Security

- Passwords hashed with bcrypt; never returned or logged.
- Short-lived JWT access tokens (default 15 minutes); opaque refresh tokens only in HTTP-only cookies; only SHA-256 hashes stored.
- Cookies: `httpOnly`, `sameSite=lax`, `secure` in production.
- RBAC with seeded permission catalog and role-permission mappings.
- Zod validation at route boundaries; query numeric values coerced explicitly.
- Rate limits on authentication and abuse-sensitive write endpoints.
- Helmet headers; credentialed CORS restricted to configured origins.