# Phase 15 A — Docker verification

## Changes made

- Replaced the broken migration history with one clean baseline migration,
  `apps/api/prisma/migrations/20261224000000_init`.
  - Old migrations were stale: one folder was empty, one added an invalid GIN
    index on a text column, and many tables (roles, permissions, auth, badges,
    contest registrations) were missing.
  - The new migration is generated from `schema.prisma` and creates all 31
    tables.
- Development API command still uses `prisma db push --accept-data-loss` so an
  existing local volume keeps working. Production uses
  `prisma migrate deploy` (see `compose.prod.yaml`).
- Added `compose.prod.yaml` as a production overlay:
  - `NODE_ENV=production` for API and worker.
  - Required secrets and URLs (JWT, database, frontend origin, OAuth callback).
  - No host ports published for Postgres, Redis, Prometheus, Grafana, or API.
  - Only the web port is published.
- Fixed API and worker Redis settings: `REDIS_HOST=redis`, `REDIS_PORT=6379`,
  `QUEUES_ENABLED=true`. Without this the API looked for Redis on localhost.
- Worker now starts with `node src/worker.js` (the real entrypoint) instead of
  the module file that exited immediately.
- Worker now waits for Postgres and Redis, and sets `DB_DRIVER=pg`.
- Web now waits for the API health check.
- Added Redis AOF persistence and an `ascend_redis_data` volume.
- Prometheus now waits for the API.
- Web `.dockerignore` now excludes all `.env*` files except `.env.example`.
- Removed the duplicate `docker/compose.yaml`. The root `compose.yaml` is the
  single entry point.

## Verified locally with Docker

| Check | Result |
| --- | --- |
| `docker compose --env-file docker/.env config` | Valid |
| `compose.yaml` + `compose.prod.yaml` config with values | Valid |
| Production config without secrets | Fails as expected |
| API image build | Built |
| Web image build | Built |
| Worker image build | Built |
| Postgres starts | Healthy |
| Redis starts | Healthy |
| API starts and connects to Postgres | Healthy (live and ready = 200) |
| Web starts | HTTP 200 on port 3001 |
| Worker starts | Running, all three queues registered |
| Prometheus starts and scrapes API | Target health = up |
| Grafana starts | HTTP 200 on `/api/health` |
| Migrations on a fresh database | Applied cleanly, 31 tables |
| Seed after migrations | Roles 2, permissions 38, badges 6 |
| Volumes | Postgres, Redis, Prometheus, Grafana volumes exist |
| Secrets in images | No env files copied; `.dockerignore` excludes them |

## Rollback and recovery

- Application rollback: redeploy the previous successful Render/Vercel deployment, or revert the commit and push to `main`.
- Database recovery: production migrations are forward-only. If a migration fails, stop the deployment, inspect the logs, restore the database from the Neon backup/branch, then redeploy the previous application version.
- Do not run `prisma db push --accept-data-loss` or destructive resets in production.
- After any rollback, verify `/health/live` and `/health/ready` on the API and load the frontend.

## GitHub Actions CD setup

For the CD workflow in `.github/workflows/cd.yml`, add these repository secrets:

- `RENDER_DEPLOY_HOOK_API`
- `VERCEL_DEPLOY_HOOK_WEB`
- `PRODUCTION_API_URL` (for example `https://ascend-api-tpfy.onrender.com`)
- `PRODUCTION_WEB_URL` (for example `https://ascend-web.vercel.app`)

Set the Render API start command to run migrations before starting:

```sh
npx prisma migrate deploy --config ./src/config/prisma.config.js && node src/server.js
```

Disable direct auto-deploy in Render and Vercel if you want GitHub Actions to be the only deployment trigger.

## Known notes

- Development `db push` can warn about data loss on old volumes. The flag is
  enabled for the local stack only. Production uses migrations.
- `docker/.env` is not tracked. Check it before production use. Production
  secrets must be set in the environment or a separate prod env file.
- The web build bakes `NEXT_PUBLIC_API_URL` at build time. Set it correctly
  before building for production.
