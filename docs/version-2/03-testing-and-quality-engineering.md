# Version 2 — Testing and Quality Engineering

## Test strategy

Testing follows a layered approach:

- **Unit tests** (`tests/unit/`): Node test runner, no database. Cover token generation/verification, permission catalog, job payloads, queue configuration, rate-limit policies, profile helpers, and outbox logic.
- **Integration tests** (`tests/integration/`): Node test runner with a real PostgreSQL database. Cover authentication, topics/subtopics, question bank, practice sessions, profile, leaderboard, contests, discussions, admin operations, and integrity/concurrency.
- **End-to-end tests** (`tests/e2e/`): Playwright browser specs against a running API and web stack. Cover authentication, practice, public pages, admin, discussions, and contests.
- **Load tests** (`tests/load/`): load runner for performance checks.
- **Static checks**: ESLint for API and web, `node --check` for all JS files, Prisma validation, OpenAPI validation, Docker Compose config validation.

## Test suites and counts

| Suite | Command | Result (local) |
|---|---|---|
| Unit | `npm run test:unit` | 60 tests pass |
| Integration | `npm run test:integration` | 112 tests pass |
| E2E | `npm run test:e2e` | Requires running stack and browser |
| Load | `npm run test:load` | Requires running stack |
| API lint | `npm --prefix apps/api run lint` | 0 errors (warnings only) |
| Web lint | `npm --prefix apps/web run lint` | 0 errors (warnings only) |
| Web build | `npm run build:web` | Not verified in this turn |
| API build | `npm --prefix apps/api run build` | Prisma generate + syntax checks |
| Config validation | `node scripts/ci-validate-config.mjs` | Passing |
| OpenAPI validation | `npm --prefix apps/api run docs:validate` | 77 paths, 91 operations |

Integration tests require a reachable PostgreSQL database with schema and seed data. They create and remove their own fixtures. They must never run against production Neon.

## CI stages

`.github/workflows/ci.yml` is organized into four independent stages:

1. **Stage 1 — API lint and unit tests**: installs API dependencies, validates configuration and OpenAPI, generates Prisma client, runs static checks, lints, runs unit tests. Uses no database service.
2. **Stage 2 — API integration and E2E tests**: starts PostgreSQL and Redis services, applies migrations, seeds authorization data, runs integration tests, installs Playwright, builds web, starts API and web servers, runs E2E tests. Shows server logs on failure.
3. **Stage 3 — Web lint and build**: installs web dependencies, lints, builds for production.
4. **Stage 4 — API Docker image build**: builds the API Docker image to verify the build.

Job dependencies are explicit. Caching is applied per package lock. Triggers: push and pull request. Secrets are handled via environment variables; no credentials are printed in logs.

## Verification matrix

| Check | Local status | Notes |
|---|---|---|
| Unit tests | Pass (60/60) | Requires `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` |
| Integration tests | Pass (112/112) | Requires Docker Postgres on 5433 |
| API lint | Pass (0 errors) | 96 warnings |
| Web lint | Pass (0 errors) | 278 warnings |
| OpenAPI validation | Pass | Bundled copy in sync |
| Config validation | Pass | |
| Docker Compose config | Pass | |
| Worker startup | Pass | Logs show all three queues registered |
| Web production build | Not verified | Interrupted during run |
| E2E tests | Not run | Requires full stack and browser |
| Docker image build | Not run locally | Covered by CI stage 4 |
| Production login | Blocked | Requires Neon migration |
| Production data display | Blocked | Requires Neon credentials |

## Quality gaps

- Web production build and E2E tests were not completed in this stabilization pass; they remain as follow-ups.
- All 170 content questions are DRAFT, so no approved content is imported; frontend data display for questions is blocked by content approval.
- Demo users and synthetic activity are not yet seeded.
- Production verification is blocked without Neon credentials.
- Lint warnings remain (unused variables/imports) but do not block CI.