# Version 2 — Engineering Decisions

Each decision records the previous problem, the engineering challenge, the decision taken, why it was selected, how it was implemented, tradeoffs, and the result and verification.

## Decision 1: Coerce query parameters and apply cursor pagination in the question repository

**Previous implementation or problem.** The questions API used `z.number()` for `limit`, which rejects string query values. The repository ignored cursor and sort parameters even though the service accepted them. Question listing could return incorrect or incomplete results.

**Engineering challenge.** Query strings are always strings in Express. Pagination and sorting must be applied in the repository, not only validated at the boundary. Invalid cursors must fail safely.

**Decision taken.** Use `z.coerce.number()` for `limit`. Apply cursor predicate in the repository and reject invalid cursors. Forward `sortBy` and `sortOrder` from service to repository.

**Why it was selected.** Coercion matches how HTTP query parameters arrive. Applying pagination in the repository keeps query logic in one place and avoids loading unbounded result sets.

**How it was implemented.** `question.validator.js` uses `z.coerce.number()`. `question.repository.js` applies the cursor condition and rejects invalid cursors. `question.service.js` forwards sort arguments.

**Tradeoffs.** Cursor-based pagination is harder to debug than offset pagination and requires stable sort keys. Invalid cursor errors must be handled by callers.

**Result and verification.** Integration tests for question bank and topic questions pass. API lint passes.

## Decision 2: Remove the dead company module and reuse Sheet/SheetQuestion

**Previous implementation or problem.** The API mounted a `company` module that referenced Prisma models absent from the schema. The frontend redirected `/company` to `/sheets`. A separate company architecture competed with the existing sheet model.

**Engineering challenge.** Determine whether a separate company module was needed or whether the existing `Sheet` and `SheetQuestion` models already represented the domain. Avoid adding Prisma models solely to support broken code.

**Decision taken.** Delete the dead `company` module and `apps/web/src/lib/api/company.js`. Keep company sheets on the existing `Sheet` and `SheetQuestion` models. The importer creates a `Company Sheets` topic with one subtopic per company and links approved questions to sheets. `/company` redirects to `/sheets`.

**Why it was selected.** The existing models already represent sheets and their questions. A second architecture would duplicate data and split ownership.

**How it was implemented.** Deleted `apps/api/src/modules/company/*` and the unused web client. Updated the Sheets empty state. Added `import-company-sheets.mjs` using existing models. Updated smoke import tests.

**Tradeoffs.** Legacy `/company` bookmarks rely on the redirect. Company-specific metadata beyond sheets would need new fields later.

**Result and verification.** Smoke import test passes. Web lint passes. No references to deleted models remain.

## Decision 3: Stabilize topic ordering with localeCompare

**Previous implementation or problem.** Topic list order depended on database collation, producing inconsistent alphabetical order across uppercase/lowercase and punctuation.

**Engineering challenge.** SQL `ORDER BY title ASC` uses database-specific collation. Consistent ordering must not depend on the database engine or locale.

**Decision taken.** Fetch topics, then sort results with `localeCompare` before returning cached data.

**Why it was selected.** `localeCompare` gives consistent, readable ordering regardless of database collation.

**How it was implemented.** `topic.service.js` sorts topic results with `localeCompare` before returning cached data.

**Tradeoffs.** Sorting happens in application memory after fetch. Cache must be invalidated on mutation.

**Result and verification.** Integration test `topics are ordered by title ascending` passes.

## Decision 4: Fix contest analytics SQL and exports

**Previous implementation or problem.** Contest analytics referenced an undefined `analyticsCache` export and used camelCase column names in raw SQL against snake_case tables, causing failures.

**Engineering challenge.** Raw SQL must use the actual database column names. Exported helpers must match route imports.

**Decision taken.** Export `getAnalyticsCacheStats`, correct SQL columns to snake_case (`topic_id`, `subtopic_id`, `question_id`), and update route wiring.

**Why it was selected.** The schema uses snake_case table columns. Aligning SQL with the schema fixes runtime errors without changing endpoint behavior.

**How it was implemented.** Updated `contest-analytics.service.js` and `contest-analytics.routes.js`.

**Tradeoffs.** Analytics endpoints remain dependent on contest data; empty databases yield empty results.

**Result and verification.** API lint passes. Route import smoke tests pass.

## Decision 5: Make XP awards idempotent under concurrent retries

**Previous implementation or problem.** Two concurrent `session_complete` awards created two ledger rows because PostgreSQL unique constraints treat NULL values as distinct, and both awards had `questionId = NULL`.

**Engineering challenge.** The unique ledger key includes nullable columns. Database constraints alone cannot prevent duplicates for NULL values.

**Decision taken.** Add a transaction-scoped advisory lock keyed by the award identity, then re-check the ledger inside the transaction. Keep the unique constraint and `P2002` fallback.

**Why it was selected.** An advisory lock serializes concurrent awards for the same identity without changing the schema or blocking unrelated awards.

**How it was implemented.** `leaderboard.service.js` acquires the lock, re-checks the ledger, then writes. Concurrency integration test verifies one row.

**Tradeoffs.** Adds lock overhead to XP awards. Lock key must be stable and collision-free.

**Result and verification.** `concurrency-idempotency` integration test passes: concurrent awards produce one row.

## Decision 6: Email/password-only authentication and production migration hardening

**Previous implementation or problem.** CI and configuration referenced unimplemented Google OAuth. Production login returned 500 because `users.password_hash` was missing. The production overlay required `GOOGLE_CALLBACK_URL`.

**Engineering challenge.** Remove stale OAuth references without weakening authentication. Ensure production schema changes are applied before serving traffic.

**Decision taken.** Remove Google requirements from config validation and `.env.example`. Remove stale OAuth integration test. Add migration `20261225000000_add_password_auth`. Make Dockerfile fail fast if `prisma migrate deploy` fails. Remove production Google requirement from compose overlay.

**Why it was selected.** Only email/password is implemented. Fail-fast migrations prevent serving against a stale schema.

**How it was implemented.** Updated `ci-validate-config.mjs`, `.env.example`, compose files, Dockerfile, and tests. Added migration and `db:migrate` script.

**Tradeoffs.** Production login remains unverified until the migration is applied to Neon. No OAuth or password reset flows.

**Result and verification.** Config validation passes. Unit and integration suites pass. Local migration applied.

## Decision 7: Content review and approval-gated importers

**Previous implementation or problem.** All 170 questions were DRAFT. The existing importer skipped DRAFT questions. No company-sheet importer existed. Bulk approval would have populated the frontend with unreviewed content.

**Engineering challenge.** Prevent unreviewed content from reaching the database while providing a safe path to approve and import content.

**Decision taken.** Generate a review report with totals, difficulty, topic/company grouping, missing explanations/options, invalid answers, duplicates, and manual-review queue. Importers reject anything not APPROVED and report skipped drafts. No bulk status change.

**Why it was selected.** Review gating keeps content quality controlled and auditable.

**How it was implemented.** `review-content.mjs` generates the report. `import-topics.mjs` and `import-company-sheets.mjs` enforce APPROVED-only import. Company sheets use existing `Sheet`/`SheetQuestion` models.

**Tradeoffs.** Frontend remains empty until manual approval. Review effort scales with content volume.

**Result and verification.** Review report generated. No content imported. Importers verified to skip drafts.

## Decision 8: Remove cache invalidation call that did not apply

**Previous implementation or problem.** Topic mutations called an invalidate helper that was not appropriate for the module, adding unnecessary cache operations.

**Engineering challenge.** Cache invalidation must correspond to valid keys. Calls without a valid key/pattern add noise and risk.

**Decision taken.** Remove the unused invalidate call and import from the topic controller.

**Why it was selected.** Only invalidate when mutation semantics require it.

**How it was implemented.** Updated `topic.controllers.js`.

**Tradeoffs.** Topic mutations rely on TTL expiry or explicit future invalidation if needed.

**Result and verification.** API lint passes. Create-topic integration test passes.