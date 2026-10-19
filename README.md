# Ascend

Ascend is an aptitude-preparation platform for placement and interview prep. It models the practice workflow a candidate actually goes through — from browsing topics down to reviewing performance — as a relational domain and exposes it through a layered REST API, with a Next.js frontend on top.

```
Topic → Subtopic → Question (+Options) → PracticeSession → Attempt → Results / Progress
```

The system is a **backend-first** project: REST API design, relational data modeling, layered architecture, validation, correct multi-step writes, authentication/authorization, and (now) observability and containerized infrastructure.

> Status: functional backend implementing the core practice workflow, content management, RBAC, derived performance aggregation, company sheets, contests, discussions, leaderboard and badges. Structured logging and request correlation are in place. The project runs as a two-app repository (`apps/api` + `apps/web`). See [Current limitations](#current-limitations).

---

## Repository layout

This is a two-application repository (two independent npm projects), not an npm-workspaces monorepo.

```
Ascend/
├── apps/
│   ├── api/                 # Express 5 + Prisma 7 REST API (plain JS, ESM)
│   └── web/                 # Next.js 15 frontend (plain JS/JSX, App Router)
├── docker/                  # Modular Docker Compose stack (see docker/README notes in compose)
├── docs/                    # Design docs (authorization, content guide, profile data)
├── Postman/                 # API collection + environments
├── package.json             # Convenience scripts (no workspaces)
├── .editorconfig .prettierrc
└── README.md
```

---

## Technology stack

| Area | Technology |
| --- | --- |
| Runtime | Node.js 24, ES Modules (`"type": "module"`) |
| API framework | Express 5 |
| Database | PostgreSQL |
| ORM | Prisma 7 (driver adapters) |
| DB driver | Neon serverless (`prisma/adapter-neon`) in production; `pg` (`prisma/adapter-pg`) for local Docker Postgres |
| Validation | zod |
| Logging | pino (structured JSON) + pino-pretty in dev |
| Auth | Google OAuth (only), JWT access token + opaque refresh token (httpOnly cookie, `AuthSession`) |
| Security | helmet, cors, compression, cookie-parser |
| Metrics | @prometheus-io/client (`/metrics`, Prometheus format) |
| Frontend | Next.js 15 (App Router), React 19, Recharts |
| Tests | Node.js built-in `node:test` (DB-backed integration tests) |
| Package manager | npm (one lockfile per app) |

---

## Architecture

```mermaid
flowchart TD
    Client["Web (Next.js)"]
    Route["Routes"]
    Controller["Controller"]
    Service["Service (business logic, validation)"]
    Repository["Repository (Prisma)"]
    DB[("PostgreSQL")]

    Client -- "HTTP / REST" --> Route
    Route --> Middleware["authenticate → requirePermission → validate"] --> Controller
    Controller --> Service --> Repository --> DB
```

- **Controller** — parses the HTTP request and delegates; no business logic.
- **Service** — business logic, validation, orchestration (incl. transactions), DTO shaping.
- **Repository** — the only layer that talks to the database, via Prisma.

Every write route runs: `authenticate → requirePermission(name) → [ownership] → validate(zod) → controller → service → repository`.

## Request flow (observability)

```
helmet → cors → requestLogger (X-Request-ID)
      → body parsers (json, urlencoded) → cookieParser → compression
      → metrics (http_requests_total, http_request_duration_seconds)
      → /health, /metrics, /api/v1 routes
      → 404 handler → global error handler
```

Application wiring lives in `src/bootstrap/`; `app.js` only builds the app and
`server.js` only owns startup/shutdown.

---

## Domain model

```mermaid
erDiagram
    USER ||--o| PROFILE : has
    USER ||--o{ PRACTICE_SESSION : starts
    USER ||--o{ ATTEMPT : makes
    ROLE ||--o{ USER : assigned
    ROLE ||--o{ ROLE_PERMISSION : grants
    PERMISSION ||--o{ ROLE_PERMISSION : in
    TOPIC ||--o{ SUBTOPIC : has
    SUBTOPIC ||--o{ QUESTION : contains
    QUESTION ||--o{ OPTION : has
    QUESTION ||--o{ ATTEMPT : answered_in
    SHEET ||--o{ SHEET_QUESTION : maps
    QUESTION ||--o{ SHEET_QUESTION : appears_in
    PRACTICE_SESSION ||--o{ ATTEMPT : records
    BADGE ||--o{ USER_BADGE : earned
    CONTEST ||--o{ CONTEST_REGISTRATION : has
    DISCUSSION ||--o{ COMMENT : has
    COMMENT ||--o{ REPLY : has
    DISCUSSION ||--o{ DISCUSSION_LIKE : has
```

Key entities: `User`, `Profile`, `Role`/`Permission`/`RolePermission`, `AuthAccount`/`AuthSession`, `Topic`/`Subtopic`/`Question`/`Option`, `Sheet`/`SheetQuestion`, `PracticeSession`/`Attempt`, `Badge`/`UserBadge`, `Contest`/`ContestRegistration`, `Discussion`/`Comment`/`Reply`/`DiscussionLike`. The full definition is in `apps/api/prisma/schema.prisma`.

### Derived, not stored

Performance (accuracy, per-topic/subtopic skill levels, heatmap, streaks, history, recommendations, leaderboard score) is **computed from `Attempt` / `PracticeSession`** on read — there is no separate summary table. This keeps performance always consistent with the underlying attempts.

---

## API overview

Base path: `/api/v1`. All routes except health/OAuth require a Bearer access token and a matching permission.

| Area | Routes (indicative) |
| --- | --- |
| Health | `GET /health`, `GET /health/live`, `GET /health/ready`, `GET /metrics` |
| Auth | `GET /auth/google`, `GET /auth/google/callback`, `POST /auth/refresh`, `POST /auth/logout`, `GET /auth/me` |
| Topics | `GET /topic/`, `GET /topic/:id/subtopics` |
| Sheets | `GET /topic/sheets`, `GET /topic/sheets/:id/questions` |
| Questions | `GET /question/?subtopicId=`, `GET /question/:questionId` |
| Practice | `POST /practice-session/`, `GET /:id`, `POST /:id/attempts`, `PATCH /:id/complete`, `GET /:id/results` |
| Profile | `GET /profile` (+ `/stats` `/history` `/heatmap` `/skills` `/continue` `/recommendations` `/progress` `/badges`), `PATCH /profile`, `DELETE /profile/avatar` |
| Leaderboard | `GET /leaderboard` |
| Discussions | `GET /discussions`, `POST /discussions` |
| Contests | `GET /contests`, `GET /contests/:id`, `POST|DELETE /contests/:id/register` |
| Admin | `POST|PATCH|DELETE /admin/topics`, `/admin/subtopics`, `/admin/questions`, `/admin/sheets`, `/admin/contests` |

The Postman collection in `Postman/` documents every endpoint with example requests, expected statuses and tests.

---

## Authentication

Google OAuth is the only sign-in method (no email/password).

1. `GET /api/v1/auth/google` → redirects to Google (sets a short-lived `oauth_state` cookie).
2. Google redirects to `GET /api/v1/auth/google/callback` → creates/loads the user + profile, opens an `AuthSession`, sets an httpOnly `refresh_token` cookie, redirects to the frontend.
3. The frontend calls `POST /api/v1/auth/refresh` (cookie) to mint a short-lived access token, kept **in memory** and sent as `Authorization: Bearer <token>`.
4. `POST /api/v1/auth/logout` revokes the session and clears the cookie.

Authorization is permission-based: `User.roleId → Role → RolePermission → Permission`. Roles are assigned out-of-band (direct DB) — there is no user-management API. See `docs/authorization.md`.

---

## Running locally

### Prerequisites

- Node.js 24+
- PostgreSQL (local, Docker, or Neon)

### Option A — Docker stack (recommended)

```bash
# from the repo root
cp docker/.env.example docker/.env      # fill in JWT + Google secrets
npm run infra:up                        # postgres + api + web + prometheus + grafana
```

Then open:

- API: http://localhost:5000/api/v1 (health: http://localhost:5000/health/ready)
- Web: http://localhost:3001
- Prometheus: http://localhost:9090
- Grafana: http://localhost:3000

Stop with `npm run infra:down`. Follow logs with `npm run infra:logs`.

### Option B — Run apps directly

```bash
npm run install:all

# API
cp apps/api/.env.example apps/api/.env   # fill in DATABASE_URL, JWT + Google secrets
npm run db:push                          # create/sync schema
npm run db:seed                          # roles, permissions, badges, profile backfill
npm run dev:api                          # http://localhost:5000

# Web (separate terminal)
npm run dev:web                          # http://localhost:3001
```

### Database driver

`DB_DRIVER` selects the Prisma driver adapter:

- `neon` (default) — Neon serverless driver; use in production / Neon-hosted Postgres.
- `pg` — standard `pg` driver; use for local Docker or self-hosted Postgres.

---

## Testing

```bash
npm run test:api        # node --test, DB-backed integration tests
```

The tests require a reachable database configured via `apps/api/.env` (`DATABASE_URL`) and the authorization seed applied (`npm run db:seed`).

---

## Observability

- **Logs:** structured JSON via pino. Every request gets an `X-Request-ID`, and completion is logged with method, normalized route, status and duration. Secrets (tokens, cookies, passwords, auth headers) are redacted.
- **Metrics:** `GET /metrics` exposes `http_requests_total` and `http_request_duration_seconds` (labelled by method, normalized route and status), plus default Node process metrics. Protect it by setting `METRICS_TOKEN` (then scrape with `Authorization: Bearer <token>`).
- **Health:** `GET /health/live` (process liveness) and `GET /health/ready` (includes a database connectivity check).

---

## Current limitations

- No rate limiting on auth/write endpoints yet.
- Refresh-token rotation has no reuse detection; JWT verification does not pin algorithm/issuer.
- Editing/removing content that users have already practised against is guarded but not yet fully soft-deleted — deleting a topic/subtopic/sheet still cascades to dependent sessions/attempts.
- Several list endpoints are unpaginated; leaderboard ranking is computed in application code.
- No CI pipeline; the site is a two-app repo without workspace tooling.
- Google OAuth is the only sign-in; no user-management API; comment/reply/like writes are model-only.

## Documentation

- `docs/authorization.md` — RBAC behavior, permission vocabulary, pipeline.
- `docs/content-guide.md` — how to add topics, subtopics, questions, sheets, contests.
- `docs/profile-data-design.md` — stored vs derived profile data.
