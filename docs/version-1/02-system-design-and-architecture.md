# Version 1 — System Design and Architecture

## System context

```mermaid
flowchart TB
    Learner[Learner browser]
    Admin[Administrator browser]
    Ops[Platform operator]

    subgraph Ascend
        Web[Next.js web app]
        API[Express REST API]
        Worker[BullMQ worker]
        DB[(PostgreSQL)]
        Redis[(Redis)]
    end

    Mail[Email / notification channel - queued jobs]
    Monitoring[Prometheus + Grafana]
    Operator[Compose / hosting environment]

    Learner --> Web
    Admin --> Web
    Web -->|/api/v1 JSON over HTTPS| API
    API --> DB
    API --> Redis
    API -->|outbox rows| DB
    Worker -->|poll/process jobs and outbox| DB
    Worker --> Redis
    Worker --> Mail
    API -->|/metrics| Monitoring
    Ops --> Monitoring
    Ops --> Operator
```

Ascend is a modular monolith with two runtime processes from the same backend codebase:

- **API process (`apps/api/src/server.js`):** serves HTTP traffic and commits business state.
- **Worker process (`apps/api/src/worker.js`):** processes BullMQ jobs and transactional outbox events.

The frontend is a separate Next.js application. It is not a server-side proxy for business logic; browser code calls the Express API using the configured public base URL.

## Container and component view

```mermaid
flowchart LR
    subgraph Browser
        Pages[Next.js App Router pages]
        ApiClient[lib API clients]
        Pages --> ApiClient
    end

    subgraph API["apps/api"]
        Bootstrap[bootstrap: helmet, cors, logging, parsers, metrics, health]
        Routes[routes/index.js]
        MW[middleware: auth, permissions, validate, rate limit]
        Modules[feature modules]
        Cache[cache-aside helpers]
        Outbox[queues + outbox]
        Bootstrap --> Routes --> MW --> Modules
        Modules --> Cache
        Modules --> Outbox
    end

    subgraph Data
        PG[(PostgreSQL via Prisma adapter)]
        RD[(Redis)]
    end

    ApiClient -->|REST /api/v1| Bootstrap
    Modules --> PG
    Modules --> RD
    Cache --> RD
    Outbox --> PG
    Outbox --> RD
    Worker[BullMQ worker] --> PG
    Worker --> RD
```

### Backend bootstrap order

`apps/api/src/bootstrap/index.js` registers middleware and routes in this order:

1. Helmet security headers
2. CORS with credential support
3. Request logging/correlation
4. Body/cookie parsers
5. Prometheus metrics endpoint
6. Health routes (`/health/live`, `/health/ready`)
7. Feature routes under `/api/v1`
8. Not-found handler
9. Central error handler

This order ensures malformed JSON, validation failures, authorization failures, and unexpected errors all produce consistent JSON envelopes and do not leak internal error details in production.

### Feature modules

| Module | Responsibilities |
|---|---|
| `auth` | Registration, login, refresh rotation, logout/revocation, current user |
| `authorization` | Permission catalog, role-permission mapping, authorization checks |
| `topics` | Topic/subtopic curriculum reads, sheet listing/progress, topic responses |
| `questions` | Question listing/details/solutions, admin CRUD, cursor pagination/filtering, version history |
| `practiceSession` | Start/resume practice or test sessions, ownership checks, answer submission, completion/results |
| `profile` | Profile, stats, history, heatmap, skills, continue session, recommendations, progress |
| `badges` | Learner badge listing and admin badge management |
| `leaderboard` | PostgreSQL aggregation, Redis projections, XP awards, rebuild |
| `discussions` | Discussions, comments, replies, likes |
| `contests` | Contest CRUD, registration, live attempts, completion, rankings, analytics |
| `companySheets` | Admin sheet create/update/delete using `Sheet` and `SheetQuestion` |
| `queues` | Job enqueueing, job status/health, transactional outbox helpers |
| `admin` | Topic/subtopic/question administration and badge routes |

Routes are composed centrally in `apps/api/src/routes/index.js` under `/api/v1`:
`/auth`, `/topic`, `/question`, `/practice-session`, `/profile`, `/profile/badges`, `/queues`, `/leaderboard`, `/discussions`, `/contests`, `/admin/contests`, `/admin`, `/admin/sheets`.

## Request lifecycle

```mermaid
sequenceDiagram
    participant B as Browser
    participant API as Express API
    participant MW as Middleware
    participant S as Service
    participant R as Repository/Prisma
    participant DB as PostgreSQL
    participant C as Redis

    B->>API: HTTP request /api/v1/...
    API->>MW: helmet, CORS, logging, parsers
    MW->>MW: authenticate JWT (protected routes)
    MW->>MW: requirePermission + Zod validation + rate limit
    MW->>S: controller call with validated input
    S->>C: read cached value (if cache-aside route)
    alt cache miss
        S->>R: query
        R->>DB: SQL
        DB-->>R: rows
        R-->>S: domain data
        S->>C: store with TTL
    end
    S->>R: transactional writes when needed
    R->>DB: BEGIN / writes / outbox / COMMIT
    S-->>MW: result or typed error
    MW-->>API: response or next(error)
    API-->>B: { success, message, data }
```

### Response and error conventions

- Success body: `{ "success": true, "message": "...", "data": ... }`.
- Validation failure: `400` with field-level details where the validator provides them.
- Authentication failure: `401`; authorization failure: `403`.
- Missing resources: `404`; conflicts/duplicates: `409`; rate limits: `429`.
- Unexpected errors are logged and masked to a generic `500` response; operational errors retain safe messages.
- Protected endpoints use `Authorization: Bearer <accessToken>`.

### Session ownership and server authority

- Practice/test session routes are guarded by `requirePracticeSessionOwnership` in addition to token authentication and permission checks.
- The client submits a selected option or answer value; the server derives correctness from the stored correct option/answer.
- Test start time is established server-side and is not accepted from client input.
- Expired tests reject new answers and can be auto-completed; completion is idempotent against already-completed sessions.
- Unique constraints on attempts prevent duplicate answers for the same session/question.
- Question read responses omit correctness and solution data where the learner is answering; review/result flows expose explanations appropriately.

## Data model

The Prisma schema contains 31 application models. They cluster into these domains:

| Domain | Models | Notable relationships and constraints |
|---|---|---|
| Identity and permissions | `Role`, `Permission`, `RolePermission`, `User`, `AuthAccount`, `AuthSession`, `Profile`, `AuditLog` | Users belong to roles; role-permission join defines RBAC; auth sessions store only hashed refresh tokens with revocation/expiry metadata; profile is one-to-one with user |
| Curriculum and questions | `Topic`, `Subtopic`, `Question`, `Option`, `Sheet`, `SheetQuestion` | Topics own subtopics; subtopics own questions; questions own options with exactly-one-correct invariant enforced in services/validation; sheets link questions through `SheetQuestion` |
| Practice and tests | `PracticeSession`, `Attempt`, `TestHistory` | Sessions belong to users/subtopics; attempts are unique per session/question; test history stores completed test snapshots |
| Progression | `Badge`, `UserBadge`, `XPLedger`, `LeaderboardSnapshot` | Ledger entries provide idempotent XP accounting; user badges join to badge definitions; leaderboard snapshots support ranking views |
| Community | `Discussion`, `Comment`, `Reply`, `DiscussionLike` | Threaded discussion data with ownership checks and uniqueness for likes |
| Contests | `Contest`, `ContestRegistration`, `ContestQuestion`, `ContestAttempt`, `ContestResult` | Registration gates participation; contest questions define the question set; attempts record answers; results store rankings/scores |
| Operations | `OutboxEvent` | Durable asynchronous event record committed with business state |

Important schema conventions:

- Primary keys are UUID strings.
- Database tables use snake_case via Prisma `@map`/`@@map`.
- Foreign keys cascade where user-owned data must be removed with the user.
- Enumerated states are represented as database enums/strings (for example session mode/status, difficulty, question type).
- `XPLedger` has a unique key over user/reason/source/session/question. Because PostgreSQL treats nullable columns as distinct in unique constraints, v2 adds an explicit transaction lock for concurrent idempotency (see v2 decisions).
- The database is accessed through Prisma driver adapters: `pg` for standard/local Postgres and Neon's serverless adapter for hosted Neon.

## Security design

- **Passwords:** hashed with bcrypt; never returned by APIs or logged.
- **Access tokens:** short-lived JWTs (default 15 minutes) carrying user id and email.
- **Refresh tokens:** opaque random values sent only as HTTP-only cookies; only SHA-256 hashes are stored in `AuthSession`. Refresh rotates the session and revokes the old token.
- **Cookies:** `httpOnly`, `sameSite=lax`, and `secure` in production.
- **RBAC:** permission strings are checked by middleware; role assignments are seeded and validated against the permission catalog.
- **Validation:** Zod schemas validate bodies, params, and query parameters at route boundaries.
- **Rate limits:** endpoint-specific policies for registration, login, refresh/logout, answer submission, test completion, contest attempts/registration, and discussion/comment creation.
- **Headers and CORS:** Helmet headers; credentialed CORS restricted to configured origin(s); production rejects `*` with credentials.
- **Logging:** Pino with redaction of password, token, cookie, authorization, email, and secret-like fields.
- **Privacy:** discussion detail responses omit private user information; error responses mask internal database details.

## Caching and background processing

- **Cache-aside:** curriculum trees, subtopic lists, sheets, and leaderboard aggregates use Redis-backed helpers with versioned keys and TTLs. Database remains the source of truth; cache failures degrade to fetching from the database.
- **XP transaction + outbox:** awarding XP updates user totals, inserts an idempotent ledger row, and inserts an `OutboxEvent` in one PostgreSQL transaction. A Redis projection is applied immediately on a best-effort basis; if it fails, the worker retries from the outbox.
- **Queues:** BullMQ jobs exist for badge evaluation, email, and notifications. Queue support is opt-in with `QUEUES_ENABLED`; when disabled, enqueue operations fail fast with a clear error.
- **Worker recovery:** outbox claiming uses conditional updates and leases so multiple workers do not process the same event concurrently; retries use bounded attempts and backoff.

## Configuration and runtime

- Environment parsing is centralized in `apps/api/src/config/env.js` with Zod validation and production safety checks for JWT secrets and CORS.
- Prisma configuration lives under `apps/api/src/config/prisma.config.js`, selecting the driver adapter based on `DB_DRIVER`.
- Local development uses Docker Compose with modular service files under `docker/`; production uses an overlay that removes exposed database/cache ports and runs migrations before the API starts.
- `DATABASE_URL`, `DIRECT_URL`, secrets, and credentials are never logged or committed.

## Scaling and reliability considerations

| Concern | Current approach | Notes / limits |
|---|---|---|
| Read-heavy curriculum | Redis cache-aside with TTL and key versioning | Invalidation must cover every mutation path |
| Leaderboard reads | PostgreSQL aggregation + cached response; Redis sorted sets for projections | Projection can lag; rebuild path exists from PostgreSQL truth |
| Concurrent answer/XP writes | DB uniqueness constraints, ownership checks, transaction locks where needed | Single-region PostgreSQL is the consistency boundary |
| Worker failures | Transactional outbox, retries, lease recovery | Queue disabled mode is explicit; worker must run to drain outbox |
| Long-running requests | Server-side deadlines for timed tests; rate limits | No generic request-level queueing |
| Observability | Pino logs, health/readiness split, Prometheus metrics, Grafana | Metrics token should be set outside local development |
