# Version 2 — Version Overview

## Goals

Version 2 stabilizes and presents the existing Ascend application without expanding its product scope. The goals are:

- Make the data-display pipeline correct: questions, topics, sheets, contests, and leaderboard data render from the real database instead of failing silently or returning empty results.
- Fix concrete defects in request handling, pagination, caching, analytics SQL, and XP idempotency.
- Remove dead code that referenced non-existent Prisma models and misdirected the frontend.
- Establish a review-gated content workflow so questions are imported only after explicit approval.
- Provide production-safe database migration handling and honest documentation of what is and is not implemented.
- Reorganize documentation, complete OpenAPI coverage, and restructure CI into four clear stages.

## Scope

Version 2 covers the same product as version 1:

- Email/password authentication with JWT access tokens and hashed opaque refresh sessions.
- Curriculum browsing, practice sessions, timed tests, results, history, and progress.
- Company sheets using the existing `Sheet` and `SheetQuestion` models.
- Contests, discussions, badges, XP, streaks, and leaderboards.
- Administration of topics, subtopics, questions, badges, sheets, and contests.
- Background jobs through BullMQ and a transactional outbox.
- Redis cache-aside, structured logging, health endpoints, Prometheus metrics.

Version 2 does not add new product features. It hardens, documents, and verifies the existing ones.

## Current feature status

| Area | Status | Notes |
|---|---|---|
| Authentication (email/password) | Working | Refresh rotation, revocation, RBAC. Production requires the `password_hash` migration. |
| Topics and subtopics | Working | Ordering made deterministic with `localeCompare` after database fetch. |
| Question listing and pagination | Working | `limit` coerced from query strings; cursor and sort parameters applied. |
| Practice sessions | Working | Server-authoritative timing, ownership checks, idempotent completion. |
| Timed tests | Working | Server start time, expiry rejection, auto-complete, test history. |
| Company sheets | Working | Uses `Sheet`/`SheetQuestion`; `/company` redirects to `/sheets`; dead module removed. |
| Profile, progress, history | Working | Stats, heatmap, skills, recommendations, continue session. |
| Leaderboard and XP | Working | PostgreSQL aggregation; Redis projections; idempotent XP under concurrency. |
| Discussions | Working | Comments, replies, likes, ownership and privacy checks. |
| Contests | Working | Registration, live attempts, completion, rankings, analytics. Analytics SQL corrected to snake_case columns. |
| Badges | Working | Definitions seeded; evaluation runs through queue or service. |
| Background jobs | Working | BullMQ queues and outbox; worker process runs; queue support opt-in via `QUEUES_ENABLED`. |
| Content pipeline | Partial | Review report generated; all 170 questions remain DRAFT; importers refuse unapproved content. |
| Demo users and activity | Not started | Blocked until approved content exists. |
| Production data display | Blocked | Requires Neon credentials and migration application. |

## Known limits and non-goals

- Google OAuth and any third-party social sign-in are not implemented; only email/password is supported.
- Password reset and transactional email delivery are not implemented.
- No native mobile apps or public shareable profile pages.
- No payment or subscription features.
- Observability is limited to structured logs, health/readiness endpoints, and Prometheus metrics. There is no centralized log aggregation or distributed tracing.
- The local Docker database and the Neon production database are separate environments; local results do not represent production.

## Content status

- Topic questions: 140 across 50 files (Simplification 30, Percentage 20, Profit and Loss 30, Ratio and Proportion 30, Average 30).
- Company questions: 30 across 10 files, all for TCS.
- Difficulty: 38 EASY, 84 MEDIUM, 48 HARD.
- Status: 170 DRAFT, 0 approved. Structural issues: one duplicate option text (PL-013) and one missing explanation (TCS-011). Exact duplicate title groups: 4. Near-duplicate pairs: 13. All 170 require manual review.

## Verification summary

- Unit tests: 60 passing.
- Integration tests: 112 passing against local Docker PostgreSQL.
- API lint: 0 errors (warnings only).
- Web lint: 0 errors (warnings only).
- OpenAPI validation: 77 paths, 91 operations, bundled copy in sync.
- Configuration validation: passing.
- Worker process: starts and registers all three queues.