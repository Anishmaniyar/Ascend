# Phase 15 B — CI pipeline

Workflow: `.github/workflows/ci.yml`

## Triggers

- Every push.
- Every pull request.
- Concurrent runs for the same ref are cancelled.

## Pipeline steps

1. Install API and web dependencies with `npm ci` (uses lockfiles).
2. Validate configuration:
   - `scripts/ci-validate-config.mjs` checks required keys in env examples
     and validates JSON files.
   - `docker compose config` validates development and production configs.
   - `prisma validate` checks the Prisma schema.
3. Generate Prisma client and run static checks (`node --check` on API files).
4. Lint API with ESLint (`npm --prefix apps/api run lint`).
5. Lint web with ESLint (`npm --prefix apps/web run lint`).
6. Apply migrations and seed the CI Postgres service database.
7. Run unit tests.
8. Run integration tests against the CI Postgres database.
9. Build the frontend (`next build`).
10. Validate Docker builds for API and web images.

Every step runs as a required step. Any failure fails the job.

## Test database

The workflow starts a `postgres:16-alpine` service container with a
dedicated `ascend_ci` database. The schema is applied with
`prisma migrate deploy` and seeded before integration tests run.

## Lint setup added

- `apps/api/eslint.config.js` and `apps/web/eslint.config.js` use a small
  ESLint 9 flat config focused on bug rules. Unused symbols are warnings.
- Added `lint` script to both apps and a `build` script to the API.
- Added `eslint` as a dev dependency in both apps. Lockfiles are updated.

## Local checks run

- `node scripts/ci-validate-config.mjs` passes.
- Development and production compose configs validate.
- `prisma validate` passes.
- API lint: 0 errors (99 warnings).
- Web lint: 0 errors (342 warnings).
