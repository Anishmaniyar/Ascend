# Ascend v1 — Engineering Decisions

- Two-app repo (apps/api, apps/web), no workspaces: keeps each app independently deployable and simple to reason about.
- Express 5 + Prisma 7 with driver adapters: Neon serverless in production, `pg` for local Docker Postgres, selected via DB_DRIVER.
- Permission-based RBAC instead of role checks in controllers: centralizes authorization and keeps routes declarative.
- Derived performance (no summary tables): avoids stale aggregates; correctness over read-time cost.
- Modular Docker Compose (one file per service, included by root compose.yaml): each service owns its config; root orchestrates.
- Structured JSON logging + request IDs: supports tracing across services without extra infra.
- Node built-in test runner (node:test): zero test framework dependency; DB-backed integration tests with unique fixtures.
