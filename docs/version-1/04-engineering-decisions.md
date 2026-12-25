# Version 1 — Engineering Decisions

Each decision records the problem, the challenge, the chosen approach, why it was chosen, how it was implemented, tradeoffs, and the evidence used to verify it.

## Decision 1: PostgreSQL with Prisma as the relational source of truth

**Problem.** Ascend must store deeply related entities: users, roles and permissions, topics and subtopics, questions and options, sessions and attempts, contests, community threads, badges, XP ledger entries, and operational outbox records. Integrity across these relationships is more important than schema flexibility.

**Challenge.** The data model has many foreign keys, uniqueness rules, transactional writes, and reporting queries. A document store would push relationship and consistency logic into application code and make cross-entity transactions harder to reason about.

**Decision.** Use PostgreSQL 16 as the single source of truth and Prisma 7 as the schema, migration, and query layer. Use driver adapters (`@prisma/adapter-pg` locally/self-hosted, `@prisma/adapter-neon` for Neon) while keeping one Prisma schema.

**Why.**

- Relational constraints enforce ownership, uniqueness, and referential integrity close to the data.
- Transactions cover multi-table invariants such as session completion, XP ledger + outbox, and contest results.
- Prisma provides a readable schema, generated client, and committed SQL migrations.
- PostgreSQL supports the raw aggregation queries needed for leaderboards and analytics.

**How.**

- `apps/api/prisma/schema.prisma` defines 31 models with UUID primary keys, snake_case table mappings, indexes, and unique constraints.
- Committed migrations under `apps/api/prisma/migrations/` are the production schema path (`prisma migrate deploy`); local development may use `db push` only for disposable data.
- `apps/api/src/config/prisma.config.js` selects the adapter from `DB_DRIVER`.
- Services use transactions for writes that must commit together; raw SQL is used only where aggregation or locking requires it.

**Tradeoffs.**

- Schema changes require migrations and coordination with deployed clients.
- Prisma's generated client and adapter setup add build complexity.
- PostgreSQL unique constraints treat `NULL` values as distinct; nullable idempotency keys need extra care (addressed in v2 for XP awards).

**Result and verification.**

- Local database contains 31 application tables plus `_prisma_migrations`; all domain tables exist and seed data loads.
- Integration tests exercise real PostgreSQL behavior for sessions, attempts, contests, discussions, leaderboards, and admin CRUD.
- Migration `20261225000000_add_password_auth` demonstrates the migration path for production schema changes.

## Decision 2: Modular monolith with layered feature modules

**Problem.** The product spans many domains, but the team needs fast iteration and a single deployable API without the operational overhead of microservices. Feature code must remain understandable as modules grow.

**Challenge.** A single Express file or controller-heavy structure would mix HTTP concerns, business rules, and SQL, making testing and security review difficult. Splitting into services too early would add network failure modes and deployment overhead.

**Decision.** Keep one Express 5 API process (plus a worker process from the same codebase) organized by feature module. Within each module use route → middleware → controller → service → repository/Prisma layers, with shared bootstrap, middleware, cache, and utility code.

**Why.**

- Module boundaries match product domains and permission names.
- Business invariants are testable at the service layer without HTTP.
- A single database transaction boundary simplifies correctness.
- One codebase can run both API and worker processes with shared models and configuration.

**How.**

- `apps/api/src/bootstrap/` registers security, CORS, logging, parsers, metrics, health, routes, not-found, and error handling in a fixed order.
- `apps/api/src/routes/index.js` mounts feature routers under `/api/v1`.
- Each module owns routes, controllers, services, repositories, validators, and tests where applicable.
- Shared middleware handles JWT authentication, permission checks, Zod validation, and rate limiting.
- `apps/api/src/worker.js` runs background processing using the same Prisma/Redis configuration.

**Tradeoffs.**

- All modules share one process and database connection pool; a heavy endpoint can affect others.
- Module boundaries are conventions rather than hard deployment boundaries.
- Shared code changes can affect multiple modules and require broad regression testing.

**Result and verification.**

- Backend module import smoke tests load every service module successfully.
- Integration suites exercise each domain through services and database fixtures.
- Route-level tests verify validation, authorization, ownership, and error mapping.
- The structure allowed targeted fixes (for example question pagination and analytics SQL) without cross-cutting rewrites.

## Decision 3: Short-lived JWT access tokens plus hashed opaque refresh sessions and RBAC

**Problem.** The API needs stateless request authentication for speed, but long-lived JWTs are difficult to revoke. The platform also needs fine-grained permissions for learner and administrator actions.

**Challenge.** Storing raw refresh tokens would expose session theft on database compromise. Putting all authorization data in JWTs would make permission changes stale until expiry. Cookie-based refresh must work with a separately hosted frontend and credentialed CORS.

**Decision.** Issue short-lived JWT access tokens (default 15 minutes) and opaque random refresh tokens delivered only in HTTP-only cookies. Store only SHA-256 hashes of refresh tokens in `AuthSession`, rotate on refresh, and revoke on logout. Enforce permissions server-side using a seeded permission catalog and role-permission mappings.

**Why.**

- Access tokens avoid a database lookup on every request.
- Opaque refresh sessions support rotation, revocation, and logout.
- Hashing refresh tokens limits damage from database disclosure.
- Server-side permission checks reflect role changes immediately and keep authorization out of client trust.

**How.**

- `auth.service.js` hashes passwords with bcrypt, creates sessions, rotates refresh tokens, and revokes sessions.
- `auth.controllers.js` sets the refresh cookie with `httpOnly`, `sameSite=lax`, `secure` in production, and clears it on logout.
- `authenticate.middleware.js` verifies access tokens; `requirePermission.middleware.js` checks the permission catalog.
- Rate limits protect register/login/refresh/logout and sensitive write endpoints.
- Pino redacts tokens, cookies, passwords, and email fields.

**Tradeoffs.**

- Access tokens remain valid until expiry after logout; short lifetimes bound the window.
- Refresh rotation requires careful concurrency handling (covered by integration tests).
- Cookie-based refresh requires correct CORS/credentials configuration and HTTPS in production.

**Result and verification.**

- Unit tests cover token generation/verification, tampering, expiry, refresh hashing, and permission catalog consistency.
- Integration tests cover refresh rotation, concurrent refresh rejection, logout revocation, and token validation.
- Production login failure was traced to a missing `password_hash` column, confirming the password-auth schema dependency; v2 adds fail-fast migrations.

## Decision 4: Server-authoritative sessions, attempts, and idempotent XP accounting

**Problem.** Practice and test results must be trustworthy. Clients can retry requests, submit duplicate answers, or manipulate timers. XP and leaderboards must not double-count on retries.

**Challenge.** Network retries and concurrent requests can create duplicate attempts or XP ledger rows. Timed tests need a server-owned clock. Session state must distinguish active, completed, expired, and review states without trusting client timestamps.

**Decision.** Make the server authoritative for session start time, answer correctness, completion, scoring, and timing. Enforce uniqueness on attempts and XP ledger entries. Commit XP updates and an outbox event in one transaction, and treat Redis leaderboards as rebuildable projections.

**Why.**

- Correctness and scoring cannot depend on client honesty.
- Database constraints and transactions provide durable guarantees under retries.
- An outbox decouples the API response from Redis projection failures.
- Storing test history snapshots preserves results even if source data changes later.

**How.**

- Practice/test services set start times server-side, validate session ownership, reject answers after expiry, and compute results from stored attempts.
- Attempt uniqueness prevents duplicate answers per session/question; completion rejects already-completed sessions.
- `awardXP` updates user totals, creates an `XPLedger` row, and enqueues an `OutboxEvent` in one Prisma transaction.
- Redis updates are best-effort; workers retry outbox events with leases and bounded backoff.
- Contest attempts validate registration, live window, question membership, and duplicate submissions; completion stores results/rankings.

**Tradeoffs.**

- Server-side validation adds queries and transaction overhead.
- Outbox processing is eventually consistent for Redis projections; PostgreSQL remains authoritative.
- Unique constraints with nullable columns do not prevent all duplicates; v2 adds an advisory transaction lock for XP idempotency.

**Result and verification.**

- Integration tests cover practice completion metrics, duplicate submissions, option/question ownership, test expiry, auto-submit, timer correctness, contest integrity/lifecycle, and XP idempotency.
- The v2 stabilization run exposed and fixed a concurrent XP duplicate-row bug for nullable `questionId`; the concurrency test now passes with one ledger row.
- Leaderboard tests verify ranking order, current-user inclusion, and sort behavior against PostgreSQL-derived data.
