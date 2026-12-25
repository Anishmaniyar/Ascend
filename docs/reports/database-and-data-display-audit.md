# Database and Data-Display Audit

Date: 2026-12-25

Scope: Phase 0–1 stabilization of the existing Ascend web app, API, local PostgreSQL database, and content pipeline. No database records were deleted or approved, and no production data was modified.

## Executive summary

The local database is structurally healthy (31 application tables plus Prisma's migrations table) and seeded with authorization/badge reference data, but it has no live learner activity or approved questions. All 170 authored questions are `DRAFT`, sheets/attempts/contests are empty, and the production database is missing the `password_hash` column required for login.

Several concrete code defects affected empty/incorrect data rendering and request handling:

- Question listing ignored pagination cursors and sort parameters and did not coerce `limit` from query strings.
- The API mounted a dead `company` module that referenced models absent from the Prisma schema.
- The Sheets page referenced a nonexistent content document in its empty state.
- Contest analytics referenced an undefined service export and used camelCase columns in raw SQL against snake_case tables.
- XP awards were not idempotent under concurrent retries because the unique ledger key included nullable columns.
- Topic ordering depended on database collation, producing inconsistent alphabetical order.
- Configuration validation and tests referenced unimplemented Google OAuth and stale policies.

All listed defects were fixed. Local unit and integration tests pass after the fixes. Production login and production data display remain unverifiable until the Neon database is migrated and credentials are provided.

## Local database inventory (before fixes)

Source: read-only queries against the local Docker PostgreSQL database (`127.0.0.1:5433`) and Prisma schema (`apps/api/prisma/schema.prisma`).

| Table / model | Rows |
|---|---:|
| `topics` | 53 |
| `subtopics` | 201 |
| `questions` | 1 |
| `options` | 2 |
| `sheets` | 0 |
| `sheet_questions` | 0 |
| `practice_sessions` | 0 |
| `attempts` | 0 |
| `contests` | 0 |
| `test_history` | 0 |
| `badges` | 6 |
| `roles` | 2 |
| `permissions` | 38 |
| `users` | 7 |

There are 32 PostgreSQL tables in `public` (31 Prisma models plus `_prisma_migrations`). The database schema is present; the sparse question data is intentional seed state, not migration corruption.

## Affected sections, root causes, and fixes

| Area | Observed problem | Root cause | Fix | Verification |
|---|---|---|---|---|
| Question listing | Cursor pagination and sort query params were accepted but ignored; numeric `limit` validation could reject string query values | Repository had no cursor predicate; service omitted sort arguments; validator used `z.number()` | `question.validator.js` uses `z.coerce.number()` for `limit`; repository applies cursor condition and rejects invalid cursors; service forwards `sortBy`/`sortOrder` | API lint; integration `question-bank` and topic question tests |
| Sheets | Empty state told users to read a missing document; stale `/company` code existed in the browser/API | Content copy and dead module left behind after architecture changed | Sheets empty state updated; deleted dead `apps/api/src/modules/company` and unused `apps/web/src/lib/api/company.js`; `/company` page now redirects to `/sheets` | Smoke import test, web lint |
| Topic display | Topic list order varied with database collation (uppercase/lowercase and punctuation) | Relied only on SQL `ORDER BY title ASC` with database-specific collation | `topic.service.js` sorts topic results with `localeCompare` before returning cached data | Integration `topics-subtopics` ordering test |
| Contest analytics | Analytics/cache-stats route referenced missing export and used wrong raw SQL column names | Endpoint left incomplete after schema rename; `analyticsCache` no longer existed | Exported `getAnalyticsCacheStats`, corrected SQL columns to snake_case (`topic_id`, `subtopic_id`, `question_id`), updated route wiring | API lint; route import smoke tests; endpoint remains dependent on contest data |
| Topic cache | Topic mutations attempted an invalidate helper that was not appropriate for the module | Unnecessary cache invalidation call | Removed unused call/import from topic controller | API lint; existing create-topic integration test |
| XP idempotency | Two concurrent `session_complete` awards created two ledger rows | PostgreSQL unique constraints treat `NULL` values as distinct; both awards had `questionId = NULL` | Added a transaction-scoped advisory lock keyed by the award identity, then re-checked the ledger inside the transaction; kept unique constraint and `P2002` fallback | `concurrency-idempotency` integration test: concurrent awards now produce one row |
| OAuth/config references | CI config validation required Google env values and a unit test expected OAuth rate-limit policies that do not exist | Documentation/tests implied OAuth that was never implemented in routes or UI | Removed Google requirements from config validation, cleaned `.env.example` comments, removed stale OAuth integration test, updated rate-limit policy test; README and docs now state email/password auth only | `node scripts/ci-validate-config.mjs`; unit and integration suites |
| Production login | `POST /api/v1/auth/login` returned 500 with `column (not available) does not exist` at Prisma `user.findUnique()` | Production database lacks `users.password_hash`; migration was committed locally but not applied to production | Migration `apps/api/prisma/migrations/20261225000000_add_password_auth/migration.sql` adds the column; `apps/api/Dockerfile` now fails fast if `prisma migrate deploy` fails; added `db:migrate` script | Local migration applied; production verification blocked pending Neon access |
| Configuration | Production overlay required `GOOGLE_CALLBACK_URL`, which would block startup for an unimplemented feature | Stale OAuth setting in `compose.prod.yaml` | Removed the production Google requirement; unrelated to the login column fix | Config review; compose file updated |

## Content review summary

Generated by `ascend-content/scripts/review-content.mjs`; full evidence is in `ascend-content/reports/content-review-report.md` and `.json`.

- Files reviewed: 50 topic files / 140 questions and 10 company files / 30 questions (170 total).
- Status: 170 `DRAFT`; 0 approved. No statuses were changed.
- Difficulty: 38 EASY, 84 MEDIUM, 48 HARD overall (topic content: 28/68/44; company content: 10/16/4).
- Structural issues: `PL-013` duplicate option text; `TCS-011` missing explanation.
- Exact duplicate title groups: `PCT-008`/`PL-005`, `PCT-009`/`PL-003`, `PCT-010`/`PL-004`, `PCT-017`/`TCS-005`.
- Near-duplicate pairs: 13 flagged for manual review.
- Manual review required: 170/170 because every question is still draft.

Importers (`import-topics.mjs`, `import-company-sheets.mjs`) now reject anything not explicitly `APPROVED` and report skipped drafts separately. No content was imported and no sheets were created. Company sheets are implemented by mapping approved questions to the existing `Sheet`/`SheetQuestion` models with a `Company Sheets` topic and one subtopic per company.

## Production and deployment constraints

- Neon credentials (`DATABASE_URL`, `DIRECT_URL`, and production environment values) are not available in the local workspace; production queries and migration application could not be verified. Do not print or commit these values.
- The production login fix requires applying the committed migration to the production database and redeploying the API. The updated Dockerfile exits on migration failure rather than serving a stale schema.
- The production data-display state is expected to remain sparse until approved content is imported and synthetic demo activity is seeded. Demo data generation must wait until the production migration and data-display paths are verified, per the user's phase ordering.
- No database records were deleted; all schema changes are in committed Prisma migrations.

## Verification performed

- `npm run test:unit` with local secrets loaded: 60 tests passed, 0 failed.
- `npm run test:integration` against local Docker PostgreSQL with `DB_DRIVER=pg`: 112 tests passed, 0 failed (after removing the obsolete OAuth test and fixing XP concurrency).
- `npm --prefix apps/api run lint`: 0 errors (existing warnings only).
- `npm --prefix apps/web run lint`: 0 errors (existing warnings only).
- `node scripts/ci-validate-config.mjs`: configuration valid.
- Read-only database counts and content review script completed; no destructive operations.

## Remaining blockers and follow-ups

1. Apply `20261225000000_add_password_auth` to production Neon and verify login on the deployed API.
2. Obtain and use production credentials securely to audit deployed data/display behavior; add guardrails if production is still missing expected seed data.
3. Review and approve selected content manually; demo data seeding is blocked until the pipeline has approved material.
4. Complete Swagger UI serving/validation, documentation reorganization, CI stage restructuring, and final smoke verification as tracked in the phase plan.
