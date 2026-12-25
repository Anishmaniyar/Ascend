# Ascend

**Ascend** is an aptitude and placement practice platform. Students work through topics and subtopics, take practice sessions or timed tests, and track progress. Administrators manage questions, topics, sheets, and contests.

Live frontend: [configured via Vercel deploy hook]

Live API: [configured via Render deploy hook]

![Node](https://img.shields.io/badge/Node.js-24-339933?logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-5.2.1-000000?logo=express&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-7.8.0-2D3748?logo=prisma&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-15.5.0-000000?logo=next.js&logoColor=white)
![React](https://img.shields.io/badge/React-19.1.0-61DAFB?logo=react&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4.1.0-06B6D4?logo=tailwindcss&logoColor=white)
![Playwright](https://img.shields.io/badge/Playwright-1.66.1-221E3A?logo=playwright&logoColor=white)

---

## What is Ascend?

Many aptitude platforms overwhelm students with scattered questions, no clear path, and no way to see progress. Ascend keeps preparation focused: pick a topic, drill subtopics, practice one question at a time or sit a timed test, and review results.

A student registers, signs in, browses topics by category, starts a session, answers questions, and receives a score with accuracy and time taken. Progress feeds the dashboard heatmap, streaks, badges, and the leaderboard. Administrators create and maintain topics, subtopics, questions, company sheets, and contests through the admin UI.

---

## Features

- Topic and subtopic browsing with search, filters, and progress bars
- Practice mode (untimed, immediate feedback) and Test mode (timed, submitted at the end)
- Question-by-question review with correct answers and solutions
- Company-specific preparation sheets with progress tracking
- Dashboard with greeting, stats, activity heatmap, recent history, and recommendations
- Progress overview with accuracy by difficulty, strengths, and weaknesses
- Leaderboards with top three highlighted and the current user pinned at the bottom
- Badges, streaks, and XP tracking
- Discussions with posts, comments, replies, and likes
- Admin management of questions, topics, subtopics, sheets, and contests
- Role-based access control and permission model
- Email/password sign-in and Google OAuth
- Refresh-token sessions stored as hashes, never raw tokens
- BullMQ background queues and Redis cache
- Prometheus metrics and Grafana dashboards
- Docker Compose local stack and production overlay
- CI: lint, unit tests, integration tests, frontend build, Docker build validation
- CD: Render API deploy hook and Vercel web deploy hook with health checks

---

## How it works

```mermaid
flowchart TD
    A[Student signs in] --> B[Browse topics]
    B --> C{Choose mode}
    C -->|Practice| D[Practice session: one question at a time]
    C -->|Test| E[Timed test session]
    D --> F[Answer question: immediate feedback]
    E --> G[Submit test: score and accuracy]
    F --> D
    G --> H[Review results]
    H --> I[Progress updates: heatmap, streak, badges, XP]
    I --> J[Leaderboard position updates]
    
    K[Admin creates topic] --> L[Admin adds subtopics]
    L --> M[Admin adds questions with options]
    M --> N[Admin builds company sheets]
    N --> O[Admin schedules contests]
```

A student browses topics, chooses practice or test mode, answers questions, and sees results. Every attempt updates progress: the activity heatmap, streak, badges, and XP, which feed the leaderboard. Administrators create topics, subtopics, questions, company sheets, and contests through the admin area.

---

## Tech stack

| Layer | Technology | Why it is used |
|---|---|---|
| API runtime | Node.js 24 | Single runtime for API and worker |
| API framework | Express 5 | REST routes and middleware |
| Database | PostgreSQL 16 | Relational store for users, questions, sessions |
| Database toolkit | Prisma 7.8.0 | Schema, migrations, and typed client |
| Database driver | @prisma/adapter-pg (local), @prisma/adapter-neon (Neon) | Connection pooling for local Postgres and Neon serverless |
| Auth | bcrypt, jsonwebtoken | Password hashing and JWT access/refresh sessions |
| Cache and queues | Redis 7, BullMQ, ioredis | Caching and background jobs |
| Logging | pino | Structured JSON logs |
| Frontend | Next.js 15, React 19 | App Router pages and client components |
| Styling | Tailwind CSS 4 | Utility-first CSS |
| Charts | recharts | Progress and performance charts |
| Icons | lucide-react | Consistent icon set |
| Testing | Node test, Playwright | Unit, integration, and end-to-end tests |
| Observability | Prometheus, Grafana | Metrics and dashboards |
| Deployment | Docker Compose, Render, Vercel | Local stack and production hosting |

---

## Architecture

```
ascend/
├── apps/api/                  # Express backend: server.js, worker.js, src/
│   ├── src/
│   │   ├── app.js             # Express app setup
│   │   ├── server.js          # API entry point (port 5000)
│   │   ├── worker.js          # BullMQ worker entry point
│   │   ├── db.js              # Prisma client instance
│   │   ├── config/            # env validation and Prisma config
│   │   ├── modules/           # Feature modules: auth, profile, topics, questions, practiceSession, contests, discussions, leaderboard, badges, company, companySheets, admin, authorization, queues
│   │   ├── routes/            # Route aggregation (routes/index.js)
│   │   ├── middleware/        # Auth, error, rate-limit middleware
│   │   ├── cache/             # Redis cache helpers
│   │   ├── shared/            # Shared utilities
│   │   └── utils/             # Helper functions
│   ├── prisma/
│   │   └── schema.prisma      # Database schema (PostgreSQL)
│   ├── scripts/               # Seed and maintenance scripts
│   ├── Dockerfile             # Multi-stage: base, deps, build, runtime
│   └── package.json
├── apps/web/                  # Next.js frontend (port 3001)
│   ├── src/
│   │   ├── app/               # App Router routes: (app), (auth), (marketing), admin
│   │   ├── components/        # UI, dashboard, marketing, layout, forms, charts
│   │   ├── context/           # Practice session context
│   │   ├── hooks/             # Custom React hooks
│   │   ├── lib/               # API clients, auth, practice session helpers
│   │   └── styles/            # Design tokens and component styles
│   ├── Dockerfile             # Multi-stage: deps, build, runner (standalone output)
│   └── package.json
├── prisma/schema.prisma       # Source of truth for the data model
├── tests/
│   ├── unit/                  # Node unit tests (auth, profile, cache, queues, etc.)
│   ├── integration/           # API integration tests (supertest against real DB)
│   ├── e2e/                   # Playwright browser tests (auth, practice, public, admin, discussions)
│   └── load/                  # Load runner scripts
├── docker/
│   ├── .env.example           # Docker stack environment template
│   ├── api/, web/, worker/    # Per-service Compose files
│   ├── postgres/, redis/      # Databases and caches
│   ├── prometheus/, grafana/  # Observability
│   └── .env                   # Local Docker env (not committed)
├── compose.yaml               # Local stack orchestration
├── compose.prod.yaml          # Production overlay (migrate deploy, no exposed DB ports)
├── .github/
│   └── workflows/
│       ├── ci.yml             # Lint, test, build, validate Docker builds
│       └── cd.yml             # Render API hook, Vercel web hook, health checks
└── package.json               # Root workspace scripts
```

---

## Getting started

### Prerequisites

- Node.js 24
- npm
- Docker and Docker Compose (for the full local stack)
- A PostgreSQL database (local Docker Postgres is provided)

### Install

Install all dependencies for both apps:

```sh
npm run install:all
```

### Environment setup

Copy the API environment template:

```sh
cp apps/api/.env.example apps/api/.env
```

Fill in `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` (generate with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`), plus any database URLs if not using Docker.

Copy the Docker stack environment template:

```sh
cp docker/.env.example docker/.env
```

The web app needs `NEXT_PUBLIC_API_URL` (see `apps/web/.env.example`).

### Run locally

With Docker Compose (recommended, starts Postgres, Redis, API, web, worker, Prometheus, Grafana):

```sh
docker compose --env-file docker/.env up -d --build
```

Stop the stack:

```sh
docker compose --env-file docker/.env down
```

View logs:

```sh
docker compose --env-file docker/.env logs -f
```

Run the API and web apps directly (requires Postgres and Redis running):

```sh
npm run dev:api
npm run dev:web
```

The API runs on port 5000. The web app runs on port 3001.

### Database commands

Generate the Prisma client:

```sh
npm --prefix apps/api run db:gen
```

Push the schema to the database (development):

```sh
npm --prefix apps/api run db:push
```

Seed authorization roles and badges:

```sh
npm --prefix apps/api run db:seed
```

In production, migrations are applied with `prisma migrate deploy` (see `compose.prod.yaml`).

### Tests

Run unit and integration tests:

```sh
npm test
```

Run unit tests only:

```sh
npm run test:unit
```

Run integration tests only:

```sh
npm run test:integration
```

Run end-to-end Playwright tests (requires `E2E_DATABASE_URL` and a browser):

```sh
npm run test:e2e
```

Run load tests:

```sh
npm run test:load
```

Lint both apps:

```sh
npm --prefix apps/api run lint
npm --prefix apps/web run lint
```

Build the web app:

```sh
npm run build:web
```

---

## Environment variables

Backend (`apps/api/.env`):

| Variable | Purpose |
|---|---|
| NODE_ENV | Environment: development, test, or production |
| LOG_LEVEL | Log level: trace, debug, info, warn, error, fatal, silent |
| HOST | HTTP host (default 0.0.0.0) |
| PORT | API port (default 5000) |
| DB_DRIVER | Database driver: pg for local Postgres, neon for Neon serverless |
| DATABASE_URL | Application connection URL (with connection pooling on Neon) |
| DIRECT_URL | Direct URL used by Prisma CLI for migrations |
| JWT_ACCESS_SECRET | Secret for signing access tokens |
| JWT_REFRESH_SECRET | Secret for signing refresh tokens |
| JWT_ACCESS_EXPIRES_IN | Access token expiry (default 15m) |
| JWT_REFRESH_EXPIRES_IN | Refresh token expiry (default 7d) |
| FRONTEND_URL | Frontend origin for cookies and redirects |
| CORS_ORIGIN | Allowed CORS origin (must match frontend) |
| METRICS_TOKEN | Optional token to protect /metrics (empty for local dev) |
| REDIS_URL | Redis connection URL |
| REDIS_HOST | Redis host (default localhost) |
| REDIS_PORT | Redis port (default 6379) |
| REDIS_PASSWORD | Redis password (optional) |
| QUEUES_ENABLED | Enable background workers (default false) |

Frontend (`apps/web/.env`):

| Variable | Purpose |
|---|---|
| NEXT_PUBLIC_API_URL | Base URL of the backend API (default http://localhost:5000/api/v1) |

Docker stack (`docker/.env`):

| Variable | Purpose |
|---|---|
| POSTGRES_USER | Postgres username |
| POSTGRES_PASSWORD | Postgres password |
| POSTGRES_DB | Postgres database name |
| NODE_ENV | API and worker environment |
| LOG_LEVEL | Log level |
| JWT_ACCESS_SECRET | Access token secret |
| JWT_REFRESH_SECRET | Refresh token secret |
| JWT_ACCESS_EXPIRES_IN | Access token expiry |
| JWT_REFRESH_EXPIRES_IN | Refresh token expiry |
| FRONTEND_URL | Frontend origin |
| CORS_ORIGIN | Allowed CORS origin |
| QUEUES_ENABLED | Enable background queues |
| METRICS_TOKEN | Metrics endpoint token |
| NEXT_PUBLIC_API_URL | Frontend API base URL |
| GRAFANA_ADMIN_USER | Grafana admin username |
| GRAFANA_ADMIN_PASSWORD | Grafana admin password |

Never commit real secrets. `docker/.env` and app `.env` files are excluded from version control.

---

## Roadmap

- Live contest-taking and scoring (contest model exists; taking is a later feature)
- Additional question types beyond MCQ and numeric
- Email notifications and password reset
- Public shareable profile pages
- Mobile app

---

## Contributing

1. Fork the repository.
2. Create a branch from `main`.
3. Make your changes and add or update tests.
4. Run lint and tests locally.
5. Open a pull request.

CI runs lint, unit tests, integration tests, frontend build, and Docker build validation on every push and pull request. CD deploys to Render (API) and Vercel (web) after CI succeeds on `main`, with health checks before marking the deploy complete.

---

## Author

Ascend maintainer

---

## License

ISC
