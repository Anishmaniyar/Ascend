# Version 2 Documentation — Hardened System

Version 2 documents the current Ascend system after the Phase 0–1 stabilization work. It describes the hardened architecture, deployment and migration behavior, testing and quality engineering, and the decisions that changed between the baseline and the current code. Version 1 documents remain the reference for the original design rationale.

## Documents

1. [`01-version-overview.md`](01-version-overview.md) — goals, scope, feature status, and known limits of the current system.
2. [`02-architecture-and-deployment.md`](02-architecture-and-deployment.md) — runtime topology, environments, configuration, database and migrations, queues, observability, and deployment.
3. [`03-testing-and-quality-engineering.md`](03-testing-and-quality-engineering.md) — test strategy, suites, CI stages, verification matrix, and quality gaps.
4. [`04-engineering-decisions.md`](04-engineering-decisions.md) — significant v2 decisions with problem, challenge, decision, rationale, tradeoffs, and verification.

## Version scope

Version 2 keeps the v1 product scope and adds:

- Hardened request handling: coerced query parameters, cursor pagination that is actually applied, stable topic ordering, and corrected contest analytics SQL.
- Email/password-only authentication with a committed `password_hash` migration and fail-fast migration handling in production.
- Removal of the dead `company` module; company sheets now use the existing `Sheet` and `SheetQuestion` models.
- Content review and approval-gated importers; no bulk approval of draft content.
- Idempotent XP awards under concurrent retries.
- Four-stage CI pipeline with isolated test database and Redis services.
- Reorganized README, versioned documentation, and validated OpenAPI contract.
- Swagger UI serving and OpenAPI validation script.

## What v2 does not claim

- Google OAuth or any third-party sign-in is not implemented.
- Password reset and transactional email delivery are not implemented.
- Observability in production is limited to structured logs, health endpoints, and Prometheus metrics; no centralized log aggregation or tracing is implemented.
- Demo users and synthetic activity are not yet seeded.
- Production login and production data display remain unverified until Neon credentials and migration application are available.