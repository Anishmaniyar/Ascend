# Version 1 — Features and Implementation

This document is an implementation reference for the baseline feature set. Base API path is `/api/v1`; protected routes require a bearer access token and the listed permission capability.

## API modules and routes

### Authentication (`/auth`)

| Method and path | Purpose |
|---|---|
| `POST /register` | Create an account and profile; rate-limited |
| `POST /login` | Verify password, create refresh session, set cookie, return access token and user |
| `POST /refresh` | Rotate refresh token/session from the cookie and return a new access token |
| `POST /logout` | Revoke the current refresh session and clear the cookie; idempotent |
| `GET /me` | Current authenticated user |

Passwords are bcrypt-hashed; refresh tokens are stored only as hashes. Registration is rate-limited at 10 attempts per 10 minutes per IP; login at 20 per 5 minutes per IP.

### Topics and sheets (`/topic`)

| Method and path | Permission | Purpose |
|---|---|---|
| `GET /` | `topics:read` | List topics with subtopic shells and question counts (cached) |
| `GET /sheets` | `sheets:read` | List company sheets with question counts and solved progress |
| `GET /sheets/:id/questions` | `sheets:read` | Sheet details and linked questions with user progress |
| `GET /:id/subtopics` | `subtopics:read` | Subtopics for a topic with question counts (cached) |

### Questions (`/question`)

| Method and path | Permission | Purpose |
|---|---|---|
| `GET /` | `questions:read` | List/filter questions by subtopic, difficulty, etc., with cursor pagination and sorting |
| `GET /:questionId` | `questions:read` | Question details |
| `GET /:questionId/version-history` | `questions:read` | Stored question version snapshots |
| `GET /:questionId/current-version` | `questions:read` | Current version snapshot |
| `POST /:questionId/update-with-version` | `questions:update` | Update question while preserving version history |

Admin create/update/delete for questions, topics, and subtopics lives under `/admin` and requires the corresponding `questions:*`, `topics:*`, or `subtopics:*` permission. The validation layer requires exactly one correct option for MCQ questions.

### Practice and test sessions (`/practice-session`)

| Method and path | Permission | Purpose |
|---|---|---|
| `POST /` | `practice:create` | Start or resume a session for a subtopic and mode |
| `GET /:id` | `practice:read` | Fetch session questions/options without leaking answers |
| `POST /:id/attempts` | `attempts:create` | Submit an answer; server derives correctness and records attempt |
| `POST /:id/toggle-review` | `practice:update` | Mark/unmark a test question for review (TEST mode) |
| `PATCH /:id/complete` | `practice:complete` | Complete and score session; enforces timing rules |
| `GET /:id/results` | `results:read` | Retrieve result breakdown and review data |

All `/:id` routes enforce session ownership. Attempts are unique per session/question. Test sessions persist server start time, track unanswered/review state, and block answers after expiry. Completing a test persists a `TestHistory` snapshot.

### Profile and progress (`/profile`, `/profile/badges`)

| Method and path | Purpose |
|---|---|
| `GET /profile` | Profile details |
| `GET /profile/stats` | XP, streak, solved, accuracy, and aggregated stats |
| `GET /profile/history` | Practice/test history with pagination |
| `GET /profile/heatmap` | Daily activity heatmap data |
| `GET /profile/skills` | Skill-level summary derived from attempts |
| `GET /profile/continue` | Active/continuable session |
| `GET /profile/recommendations` | Suggested next practice content |
| `GET /profile/progress` | Progress overview using attempts (overview docs also reference `progress` route naming; UI links to progress page) |
| `PATCH /profile` | Update profile fields |
| `DELETE /profile/avatar` | Remove avatar |
| `GET /profile/badges` | List learner badges |

### Leaderboard and XP (`/leaderboard`)

| Method and path | Permission | Purpose |
|---|---|---|
| `GET /` | `leaderboard:read` | Paginated leaderboard sorted by score/questions/accuracy/streak |
| `GET /rank` | `leaderboard:read` | Current user rank/total/score |
| `GET /top` | `leaderboard:read` | Top users by period |
| `POST /xp/award` | `xp:award` | Award XP through the idempotent ledger flow (primarily internal/admin) |
| `POST /rebuild` | `xp:rebuild` | Rebuild Redis leaderboard projections from PostgreSQL |

### Discussions (`/discussions`)

- `GET /` and `GET /:id`: list and detail with privacy filtering.
- `POST /`, `PUT /:id`, `DELETE /:id`: create, update (owner only), delete (owner only).
- `POST /:id/comments`, `POST /comments/:commentId/replies`: create comments/replies with rate limits.
- `POST /:id/like`, `DELETE /:id/like`: idempotent like/unlike behavior.

### Contests (`/contests` and `/admin/contests`)

- `GET /contests`, `GET /contests/:id`: browse contests.
- `POST /contests/:id/register`, `DELETE /contests/:id/register`: register/unregister.
- `POST /contests/:id/attempts`: submit an answer during the live window with validation that the question belongs to the contest.
- `POST /contests/:id/complete`: complete a contest and calculate/store rankings.
- `GET /contests/:id/results`, `GET /contests/:id/attempts`: stored results and user attempts.
- `POST/PATCH/DELETE /admin/contests...`: administrator contest management.
- Analytics endpoints are grouped under `/contests/analytics` (topic/subtopic accuracy, daily heatmap, topic trend, user progress, strong/weak topics) and admin analytics/cache-status routes with `contests:admin`.
- `POST /admin/sheets`, `PATCH /admin/sheets/:id`, `DELETE /admin/sheets/:id`: company sheet administration.

### Administration (`/admin`, `/admin/badges`)

- Topic, subtopic, and question create/update/delete routes.
- Badge listing/create/update/delete (`badges:manage`).
- Seed script creates roles, permission catalog, and default badges; `test-history`/reference data are maintained through scripts or admin APIs.

### Queues (`/queues`)

- `POST /badge-evaluate`: enqueue badge evaluation for the current user context.
- `POST /send-email`, `POST /send-notification`: admin-only jobs.
- `GET /job-status/:jobId`, `GET /failed-jobs`, `GET /health`, `POST /retry-failed`: job operations/health.

## Frontend route map

Next.js App Router groups under `apps/web/src/app`:

| Group | Routes | Purpose |
|---|---|---|
| Marketing | `/` | Public landing page with editorial hero/features and top-left logo |
| Auth | `/login`, `/register`, `/admin-login` | Authentication screens |
| Learner app | `/dashboard` | Overview, stats, activity, recommendations |
| | `/topics`, `/topics/[topicId]`, `/topics/[topicId]/[subtopicId]` | Curriculum browsing and subtopic question list |
| | `/practice/session`, `/practice/session/result` | Practice/test session runner and result review |
| | `/practice-history`, `/practice-history/[sessionId]` | History list and session detail |
| | `/progress` | Progress overview |
| | `/sheets`, `/sheets/[sheetId]` | Company sheets |
| | `/company` | Redirect to `/sheets` for legacy bookmarks |
| | `/leaderboard`, `/badges` | Ranking and badges |
| | `/contests`, `/contests/[contestId]` | Contest list/detail and participation |
| | `/discussions`, `/discussions/[discussionId]` | Community |
| | `/profile`, `/settings`, `/system` | Profile, settings, system/status pages |
| Administration | `/admin` | Admin management surface |

Client code is organized into `components/`, `lib/` API/auth helpers, `context/` practice session state, `hooks/`, and shared styles. The marketing layout was refreshed in v2; the learner shell and dashboard were also revised in v2 (see version-2 docs).

## Content pipeline

- Content lives in `ascend-content/` as topic and company JSON files.
- `ascend-content/scripts/review-content.mjs` performs read-only quality review: total counts, difficulty distribution, status, structural issues, exact duplicates, near-duplicate candidates, and manual-review queue. Reports are written under `ascend-content/reports/`.
- `import-topics.mjs` imports only `APPROVED` questions/options and skips drafts/rejected records with explicit reporting.
- `import-company-sheets.mjs` uses the existing `Sheet`/`SheetQuestion` model: ensures a `Company Sheets` topic, a subtopic per company, sheets linked to approved company questions, and derived difficulty/estimated time. It refuses unapproved content.

## Implementation conventions

- **Layering:** route → middleware (auth/permission/validation/rate limit) → controller → service → repository/Prisma. Controllers handle HTTP shape; services enforce invariants; repositories encapsulate queries.
- **Errors:** `AppError` with status codes; async handlers wrapped with `asyncHandler`; central error middleware maps known Prisma errors (`P2002` → 409) and masks unexpected details.
- **Validation:** Zod schemas colocated with modules; query numeric values must be coerced explicitly (`z.coerce.number()`), not assumed to be numbers.
- **Transactions:** multi-write invariants (XP + ledger + outbox, session completion, contest completion) execute inside Prisma transactions.
- **Caching:** cache reads through helpers; invalidate only when mutation semantics require it; avoid cache calls that do not correspond to a valid key/pattern.
- **Content integrity:** no seeding of fake activity or question approval; every content status transition is explicit and reviewable.
- **Security:** never return correct flags/solutions on active question reads; never expose private user fields; never log secrets, tokens, cookies, or raw connection strings.
