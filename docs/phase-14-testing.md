# Phase 14 — Automated Testing

Status: test suite organised. No tests were executed while preparing this
document (database and Redis were not running). Counts below are taken from
the test definitions in the files.

## Test structure

```
tests/
  unit/                      pure logic, no database or network
    api-quality/             error mapping, validation, API quality rules
    authentication/          JWT and token service rules
    authorization/           permission catalog and role assignments
    cache/                   cache key versioning and cache-aside helper
    contests/                contest status transitions
    profile/                 initials, streaks, skill level
    queues/                  queue config, job payloads, outbox
    rateLimit/               distributed rate limiter
  integration/               PostgreSQL-backed (skip when database is down)
    admin/                   admin CMS and RBAC
    authentication/          OAuth find-or-create, refresh rotation,
                             logout revocation, token validation, concurrency
    contests/                contest lifecycle and integrity
    discussions/             discussion workflows and reliability
    integrity/               concurrency and idempotency
    leaderboard/             ranking and tie-breaking
    practice/                sessions, completion, test lifecycle, timer,
                             submission integrity
    questions/               question bank and options
    smoke.test.js            backend module import smoke test
    topics/                  topics and subtopics
  helpers/                   (none yet)
apps/api/test/               legacy DB-backed suite (authorization, profile and
                             badges, content/community)
apps/web/                     no test setup
```

Run commands:

- `npm run test:unit` — unit tests under `tests/unit`.
- `npm run test:integration` — integration tests under `tests/integration`.
- `npm run test:api` — legacy DB-backed suite under `apps/api/test`.
- `npm test` — unit and integration.

## Cleanup done in this phase

- Moved `tests/unit/authorization.test.js` into
  `tests/unit/authorization/authorization.test.js` to match the module layout.
- Merged `tests/unit/profile.test.js` into
  `tests/unit/profile/profile-helpers.test.js` and removed the duplicate file.
  All assertions were kept.
- Removed the placeholder `tests/load/smoke.test.js` (it only summed numbers
  and did not test the app), the `test:load` script, and its README entry.

## Coverage mapping

| Requested area | Where it is tested |
| --- | --- |
| Authentication utilities | `unit/authentication/token.service.test.js` |
| Authorization / permissions | `unit/authorization`, `integration/admin`, `apps/api/test/authorization.test.js` |
| Answer evaluation, accuracy, scoring | `integration/practice/practice-session.test.js`, `practice-completion.test.js` |
| Practice completion | `integration/practice/practice-completion.test.js`, `practice-session.test.js` |
| Test deadline / timing | `integration/practice/timer-correctness.test.js`, `test-lifecycle.test.js` |
| XP and badges | `apps/api/test/profile.test.js`, `integration/leaderboard` |
| Leaderboard tie-breaking | `integration/leaderboard/leaderboard.test.js` |
| Contest lifecycle | `unit/contests/contest-status.test.js`, `integration/contests/*` |
| Analytics / progress | `integration/leaderboard`, `apps/api/test/content.test.js` |
| Pagination and filtering | `apps/api/test/content.test.js` |
| Database transactions, idempotency | `integration/integrity/concurrency-idempotency.test.js` |
| Duplicate answers, concurrent completion, contest submissions | `integration/practice/submission-integrity.test.js`, `integration/contests/contest-integrity.test.js`, `integration/authentication/concurrency.test.js` |
| Negative cases (missing fields, invalid IDs, unauthorized, malformed payloads) | `unit/api-quality`, `integration/*` validation assertions |

## Test report (from definitions, not executed)

| Metric | Count |
| --- | --- |
| Total defined tests (unit + integration + legacy API) | 215 |
| Unit tests (`tests/unit`) | 60 |
| Integration tests (`tests/integration`) | 105 |
| Legacy API integration tests (`apps/api/test`) | 50 |
| E2E tests | 0 |
| Passed / failed / skipped | Not recorded — tests were not run |
| Coverage percentage | Not measured |
| Coverage scope | API services, middleware, validators, cache, queues, integration flows |

## Important untested areas

- No end-to-end browser tests (no Playwright or Cypress setup in `apps/web`).
  Critical student and admin journeys are not automated.
- No frontend component or page tests.
- OAuth flow is covered at the service level, not through a real Google login.
- Redis failure paths are covered in memory only; no live Redis test.
- Load and performance testing were not implemented (only the removed
  placeholder existed).
- Coverage was not measured because tests were not run.
