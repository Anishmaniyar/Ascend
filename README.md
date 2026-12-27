<div align="center">

# Ascend


Ascend is an aptitude and placement preparation platform for students preparing for campus placements and competitive exams.

 Deployed web app: <https://ascend-web.vercel.app>
- Deployed API: <https://ascend-api-tpfy.onrender.com>
- API liveness check: <https://ascend-api-tpfy.onrender.com/health/live>

![Node.js](https://img.shields.io/badge/Node.js-22-339933?logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15-316192?logo=postgresql&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-7-2D3748?logo=prisma&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)
![Prometheus](https://img.shields.io/badge/Prometheus-E6522C?logo=prometheus&logoColor=white)
![Grafana](https://img.shields.io/badge/Grafana-F46800?logo=grafana&logoColor=white)
![Loki](https://img.shields.io/badge/Loki-F46800?logo=grafana-loki&logoColor=white)
![Alloy](https://img.shields.io/badge/Alloy-F46800?logo=grafana&logoColor=white)

</div>


## Overview

Ascend is a full-stack web application split into two independently deployable apps:

- **`apps/api`**: Express 5 REST API using Prisma 7 with PostgreSQL, Redis caching, BullMQ background jobs, JWT access tokens, and hashed refresh-token sessions.
- **`apps/web`**: Next.js 15 App Router frontend for learners, public marketing pages, and an admin area.

The product covers the full study loop: browse topics, start a practice or test session, answer server-validated questions, complete the session, and review results. Completed work updates activity history, XP, badges, streaks, and leaderboards. Administrators manage topics, subtopics, questions, badges, company sheets, and contests.

## Features

### Learner experience

- Topic and subtopic browsing with question counts
- Practice mode with immediate answer feedback and explanations/solutions
- Timed test mode with server-controlled start/expiry and auto-submit support
- Session results with correct answers, solutions, accuracy, and time tracking
- Company-specific preparation sheets with progress tracking
- Dashboard with stats, activity heatmap, recent history, and recommendations
- Progress overview, badges, XP, streaks, and leaderboards
- Practice history and profile/settings pages
- Discussions with comments, replies, and likes
- Contests: listing, registration, live attempts, completion, and stored rankings
- Email/password registration and login; access tokens plus HTTP-only refresh-token cookies
- Route protection and role-based permissions

### Administration

- Create, update, and delete topics, subtopics, questions, and options
- Create, update, and delete badges
- Create, update, and delete company sheets
- Create and manage contests and view contest analytics
- Question bank read/write APIs with validation (one correct option required)

### Platform

- PostgreSQL relational data model (31 Prisma models)
- Prisma migrations, including password authentication support
- Redis cache-aside for curriculum and leaderboard reads
- Transactional outbox and BullMQ background queue support
- Rate limiting on authentication and abuse-sensitive write endpoints
- Structured Pino logging with secret redaction
- Prometheus metrics (`/metrics`) and Grafana dashboards
- Docker Compose development stack and production overlay
- Unit, integration, browser end-to-end, and load tests
- Content review and approval-gated import scripts in `ascend-content/`
- CI workflow with lint, unit tests, integration tests, web build, and Docker image build stages

### Not implemented

- Google OAuth or any third-party social sign-in (the UI/API currently support email/password only)
- Password reset and transactional email delivery
- Mobile apps or public shareable profile pages

## Tech stack

| Layer | Technology | Role |
|---|---|---|
| Runtime | Node.js 24 | API, worker, scripts, and tooling |
| API framework | Express 5 | REST endpoints and middleware |
| Database | PostgreSQL 16 | Source of truth for all application data |
| ORM / migrations | Prisma 7 (`@prisma/adapter-pg`, `@prisma/adapter-neon`) | Schema, migrations, typed database client |
| Auth | `bcrypt`, `jsonwebtoken` | Password hashing, short-lived access tokens, opaquely stored refresh sessions |
| Cache | Redis 7, `redis`, `ioredis` | Cache-aside reads and leaderboard projections |
| Background jobs | BullMQ | Badge evaluation, email, and notification jobs |
| Validation | Zod 4 | Request-body validation |
| Logging and metrics | Pino, `@prometheus-io/client`, Prometheus, Grafana | Structured logs and observability |
| Frontend | Next.js 15 (App Router), React 19 | Learner, marketing, and admin UI |
| Styling / charts / icons | Tailwind CSS 4, Recharts, lucide-react | Styling, progress charts, icons |
| Testing | Node test runner, Supertest, Playwright | Unit, API integration, browser end-to-end, load tests |
| Local / production stack | Docker Compose, Render, Vercel | Local services and hosted API/web |

## Architecture

```mermaid
flowchart LR
    U[Browser / Next.js client] -->|HTTPS REST /api/v1| API[Express API]
    API -->|Prisma adapter - pg or Neon| DB[(PostgreSQL)]
    API -->|cache-aside reads, projections| REDIS[(Redis)]
    API -->|outbox rows in same transaction| DB
    WORKER[BullMQ worker] -->|outbox + jobs| DB
    WORKER --> REDIS
    API -->|/metrics| PROM[Prometheus]
    PROM --> GRAF[Grafana]
    WEB[Next.js web app] --> U
```

**Request flow**

1. A browser calls the Next.js app; client code talks to the Express API under `/api/v1`.
2. Login issues a short-lived JWT access token and sets a hashed opaque refresh token in an HTTP-only cookie. Protected routes authenticate the JWT and check role permissions.
3. Feature modules validate input, enforce business rules in services, and access PostgreSQL through Prisma repositories.
4. Read-heavy curriculum and leaderboard responses use Redis cache-aside. XP awards commit the user update, ledger row, and outbox event in one database transaction; Redis leaderboard updates are applied as a projection and retried by the worker on failure.
5. Prometheus scrapes API metrics; Pino emits structured logs with secrets and sensitive fields redacted.

**Repository layout**

```
apps/
  api/
    src/
      bootstrap/          # Helmet, CORS, logging, parsers, metrics, health, routes, errors
      config/             # Environment validation, Prisma config
      modules/            # auth, topics, questions, practiceSession, profile, badges,
                          # leaderboard, discussions, contests, companySheets, queues, admin
      routes/             # /api/v1 router composition
      middleware/         # Authentication, authorization, validation, rate limiting
      cache/              # Redis cache-aside helpers
      shared/             # Logging, rate limiting, queue/outbox utilities
      utils/              # Error and async helpers
    prisma/
      schema.prisma       # Data model
      migrations/         # Committed SQL migrations
    scripts/              # Authorization seed and maintenance scripts
    Dockerfile
  web/
    src/
      app/                # App Router: (marketing), (auth), (app), admin
      components/         # UI, layout, marketing, dashboard, forms, charts
      lib/                # API clients, auth helpers, session helpers
      context/ hooks/ styles/
    Dockerfile
swagger/openapi.yaml      # OpenAPI specification
ascend-content/           # Topic/company content JSON and review/import scripts
tests/
  unit/                   # Node unit tests
  integration/            # Service/database integration tests
  e2e/                    # Playwright browser specs
  load/                   # Load runner
docker/
  postgres/ redis/ api/ web/ worker/ prometheus/ grafana/  # Per-service Compose files
compose.yaml              # Local stack includes the services above
compose.prod.yaml         # Production overlay
.github/workflows/        # CI and CD workflows
scripts/                  # CI/config validation helpers
docs/                     # Versioned documentation and reports
```

## API overview

- Base URL (local): `http://localhost:5000/api/v1`
- Authentication: `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `GET /auth/me`
- Health: `GET /health/live` (process liveness) and `GET /health/ready` (includes database check)
- Metrics: `GET /metrics` (optional `METRICS_TOKEN` bearer protection)
- OpenAPI specification: `swagger/openapi.yaml`
- Versioned documentation: [`docs/README.md`](docs/README.md)

Successful JSON responses follow `{ "success": true, "message": "...", "data": ... }`. Protected routes require `Authorization: Bearer <accessToken>`; the refresh token is stored in an HTTP-only cookie and is never returned in a JSON body.

## Getting started

### Prerequisites

- Node.js 24 and npm
- Docker and Docker Compose (for the full local stack)
- A PostgreSQL database and Redis instance (provided by the Docker stack)

### 1. Configure environment files

```sh
cp apps/api/.env.example apps/api/.env
cp docker/.env.example docker/.env
cp apps/web/.env.example apps/web/.env.local
```

Fill in `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` in `apps/api/.env` and `docker/.env`. Generate values with:

```sh
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Never commit real credentials. Local Docker Postgres is published on `127.0.0.1:5433`; API on `127.0.0.1:5000`; web on `127.0.0.1:3001`.

### 2. Start the local stack

```sh
npm run docker:up
```

This builds and starts Postgres, Redis, the API, the BullMQ worker, the web app, Prometheus, and Grafana using `compose.yaml` and `docker/.env`. Useful scripts:

```sh
npm run docker:logs
npm run docker:down
```

The development API container runs `prisma db push`, seeds authorization data, and starts the server. Never use `db push` against production.

To run services directly instead (requires Postgres and Redis):

```sh
npm run install:all
npm run dev:api
npm run dev:web
```

With direct execution, set `DB_DRIVER=pg` and point `DATABASE_URL`/`DIRECT_URL` at `127.0.0.1:5433` for the Docker Postgres instance.

### 3. Database commands

```sh
npm --prefix apps/api run db:gen      # Generate Prisma client
npm --prefix apps/api run db:push     # Sync development schema (local only)
npm --prefix apps/api run db:seed     # Seed roles, permissions, and badges
npm --prefix apps/api run db:migrate  # Apply committed migrations (production-safe)
```

Production deployments run `prisma migrate deploy` before starting the API. If a migration fails, the container exits instead of serving against a stale schema. The `20261225000000_add_password_auth` migration adds `users.password_hash`, which is required for email/password login.

### 4. Tests and checks

Unit tests use Node's test runner. Integration tests require a reachable PostgreSQL database with the schema and seed data; they create and remove their own fixtures.

```sh
npm run test:unit
npm run test:integration
npm test
```

Set `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` in the environment (or in `apps/api/.env`) before running unit tests locally.

Browser tests (Playwright; requires a running web/API stack and an installed browser):

```sh
npm run test:e2e
```

Load tests:

```sh
npm run test:load
```

Lint and build:

```sh
npm --prefix apps/api run lint
npm --prefix apps/web run lint
npm run build:web
node scripts/ci-validate-config.mjs
```

## Environment variables

Backend (`apps/api/.env`):

| Variable | Purpose |
|---|---|
| `NODE_ENV` | `development`, `test`, or `production` |
| `LOG_LEVEL` | Pino log level |
| `HOST` / `PORT` | API bind address and port (defaults `0.0.0.0` / `5000`) |
| `DB_DRIVER` | `pg` for standard Postgres, `neon` for Neon serverless |
| `DATABASE_URL` | Application database connection URL |
| `DIRECT_URL` | Direct database URL used by Prisma CLI migrations |
| `JWT_ACCESS_SECRET` | Required in production; signs short-lived access tokens |
| `JWT_REFRESH_SECRET` | Required in production; guards refresh-token generation |
| `JWT_ACCESS_EXPIRES_IN` / `JWT_REFRESH_EXPIRES_IN` | Token and session lifetimes (defaults `15m` / `7d`) |
| `FRONTEND_URL` / `CORS_ORIGIN` | Frontend origin and allowed CORS origin (not `*` in production) |
| `METRICS_TOKEN` | Optional bearer token for `/metrics` |
| `REDIS_URL`, `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD` | Redis connection settings |
| `QUEUES_ENABLED` | Enables background queues and worker processing |

Frontend (`apps/web/.env.local`):

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_API_URL` | API base URL baked into the browser bundle (local default `http://localhost:5000/api/v1`) |

Docker stack (`docker/.env`):

| Variable | Purpose |
|---|---|
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` | Local Postgres credentials and database |
| `NODE_ENV`, `LOG_LEVEL` | API/worker runtime settings |
| `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` | JWT secrets (required for authenticated flows) |
| `JWT_ACCESS_EXPIRES_IN`, `JWT_REFRESH_EXPIRES_IN` | Token lifetimes |
| `FRONTEND_URL`, `CORS_ORIGIN` | Browser origins allowed by the API |
| `QUEUES_ENABLED` | Enables Redis-backed queue workers |
| `METRICS_TOKEN` | Optional metrics scraping protection |
| `NEXT_PUBLIC_API_URL` | Browser-facing API base URL |
| `GRAFANA_ADMIN_USER`, `GRAFANA_ADMIN_PASSWORD` | Grafana admin credentials |

## Content workflow

Content source files live under `ascend-content/`. Questions are authored as `DRAFT` and must be reviewed and explicitly marked `APPROVED` before import. The importers refuse to create unapproved questions; demo or placeholder data is never inserted automatically.

```sh
node ascend-content/scripts/review-content.mjs
node ascend-content/scripts/import-topics.mjs
node ascend-content/scripts/import-company-sheets.mjs
```

- `ascend-content/reports/content-review-report.md` / `.json`: content totals, difficulty and topic breakdowns, structural issues, duplicate/near-duplicate findings, and review status.
- `ascend-content/reports/import-report.json` and `company-import-report.json`: import outcomes.
- Company prep uses the existing `Sheet` and `SheetQuestion` models; the company importer creates a `Company Sheets` topic with per-company subtopics and links approved questions to sheets.

## Deployment

- The API is deployed on Render and the web app on Vercel. `render.yaml` and `.github/workflows/cd.yml` describe deploy hooks/health checks; automatic CD is outside the current stabilization scope and should be validated before relying on it.
- The production overlay (`compose.prod.yaml`) serves only the web port, applies migrations, seeds authorization data, and expects production secrets via `docker/.env.prod`.
- Production requires the Neon database and credentials configured outside the repository. The login 500 incident was caused by the production database missing the `password_hash` column; apply the committed migration and redeploy the API.

## CI

`.github/workflows/ci.yml` is organized into four independent stages:

1. API lint and unit tests
2. API integration tests against an isolated PostgreSQL/Redis service setup
3. Web lint, build, and static checks
4. API Docker image build validation

See [`docs/version-2/03-testing-and-quality-engineering.md`](docs/version-2/03-testing-and-quality-engineering.md) for the verification matrix and [`docs/reports/database-and-data-display-audit.md`](docs/reports/database-and-data-display-audit.md) for the stabilization audit.

## Contributing

1. Create a branch from `main`.
2. Keep changes scoped and add or update tests where behaviour changes.
3. Run the relevant lint, unit, integration, and build checks locally.
4. Do not commit secrets, approve content in bulk, or add unverified feature claims.
5. Open a pull request; CI runs the four stages above.

## License

ISC
