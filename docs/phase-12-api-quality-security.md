# Phase 12 — API quality, security, and abuse protection

## A. API quality

- Response envelope: success responses are `{ success: true, message, data }`;
  errors are `{ success: false, message, ... }`. Validation failures add
  `errors: [{ field, message }]`.
- Status codes: 400 validation / malformed JSON, 401 unauthenticated,
  403 forbidden / insufficient permission, 404 missing, 409 conflict,
  413 body too large, 429 rate limited.
- Error handling: central `errorHandler` maps Prisma P2002/P2003/P2025, maps
  body-parser errors (`status` + `type`) to 400/413, and masks 5xx messages
  as `Internal Server Error`. Stack traces are only included when
  `NODE_ENV=development`.
- Validation: Zod validation on all write endpoints, including contest
  attempts (`questionId`, `selectedOptionId` UUIDs) and discussion
  comments/replies (`content` 1–2000 chars).
- Pagination/filtering/sorting: discussions paginate with clamped `page` and
  `limit` (1–100) and validated `sort` (`newest`, `oldest`, `mostLiked`);
  question listing has filters, cursor pagination, and sorting.
- Ownership: practice sessions use ownership middleware; contest attempts
  require registration; write permissions are enforced with
  `requirePermission`.
- Info leakage: responses never include token hashes, secrets, or stack
  traces in production. `/auth/me` returns only id, name, email, avatar.

## B. Rate limiting

Implementation: fixed-window counter in Redis using a single Lua script
(`INCR` + first-time `PEXPIRE`) so counting is atomic across API instances.
Headers on every limited response: `X-RateLimit-Limit`,
`X-RateLimit-Remaining`, `X-RateLimit-Reset`. Blocked requests return
`429 { success: false, message, retryAfter }` with `Retry-After` in seconds.

Policies (`src/middleware/rateLimit.middleware.js`):

| Policy | Scope | Limit | Window |
| --- | --- | --- | --- |
| OAUTH_START | IP | 30 | 5 min |
| OAUTH_CALLBACK | IP | 30 | 5 min |
| AUTH_REFRESH | IP | 60 | 5 min |
| AUTH_LOGOUT | IP | 60 | 5 min |
| ANSWER_SUBMIT | User | 120 | 1 min |
| TEST_COMPLETE | User | 10 | 1 min |
| CONTEST_ATTEMPT | User | 120 | 1 min |
| CONTEST_REGISTER | User | 20 | 10 min |
| DISCUSSION_CREATE | User | 10 | 10 min |
| COMMENT_CREATE | User | 30 | 10 min |

Redis outage behavior: if Redis is unavailable or errors, the limiter falls
back to a per-instance in-memory counter. Requests are still limited, but
counters are not shared between instances until Redis recovers. The limiter
never fails the request on an unexpected internal error (fail open + warn).

Behind a reverse proxy, configure `trust proxy` so `req.ip` is the client IP.
This is not enabled by default.

## C. Security checks

- Helmet: enabled with default security headers.
- CORS: `CORS_ORIGIN` supports a comma-separated allowlist; only listed
  origins are reflected. `*` is rejected when `NODE_ENV=production`.
- CSRF: refresh/oAuth state cookies are `httpOnly`, `sameSite=lax`, and
  `secure` in production. State-changing endpoints require a Bearer access
  token (kept in memory by the client). No CSRF token is issued; this relies
  on SameSite + Authorization header. Add a CSRF token if access tokens are
  ever moved into cookies for cross-site flows.
- Input validation: Zod schemas on write endpoints; unknown/invalid payloads
  rejected with 400.
- SQL injection: all raw SQL uses Prisma tagged templates (parameterized).
  No `$queryRawUnsafe` / `$executeRawUnsafe` usage.
- XSS: API returns JSON only; React escapes rendered text.
- Cookies: `httpOnly`, `secure` in production, `sameSite=lax`.
- Redaction: pino redacts password, token, accessToken, refreshToken,
  authorization, cookie, secret, apiKey, and related paths.
- Secrets: `.env` is git-ignored and not tracked.
- Environment separation: production validates `CORS_ORIGIN != "*"` and
  cookie security derives from `NODE_ENV`.
- Object IDs: ownership and permission checks run per request; IDs are
  never trusted for authorization.
- Privilege escalation: role and permissions are loaded from the DB on every
  request; request bodies cannot set roles/permissions.

### Dependency audit

`npm audit fix` updated vulnerable transitive packages within semver ranges
(including `zod`). Remaining high advisories are transitive dependencies of
the Prisma CLI (`mysql2`, `effect`) and require a breaking Prisma upgrade to
Prisma 8. This is tracked as a follow-up; the app itself uses PostgreSQL.

## D. Abuse and integrity checks

- Excessive answer submissions: `ANSWER_SUBMIT` limiter + duplicate attempt
  rejected by unique `(sessionId, questionId)`.
- Repeated test completion: conditional `completed=false` update + limiter.
- XP manipulation: XP award endpoint requires `xp:award` permission; XP is
  ledger-backed and idempotent via unique constraint.
- Duplicate contest registration: unique `(contestId, userId)` + limiter.
- Unauthorized content access: permission + ownership + registration checks.
- Excessive discussion creation: `DISCUSSION_CREATE` limiter.
- Invalid pagination: clamped to page >= 1 and limit 1–100.
- Malformed bodies: mapped to 400, oversized to 413.

## Verification

- Unit tests: rate limiter (limit, 429 + Retry-After, policies), error
  handler (400 malformed JSON, 409 Prisma, 500 masking), and validation
  schemas. Run with `node --test tests/unit/rateLimit/*.test.js
  tests/unit/api-quality/*.test.js`.
- Not run: DB-backed integration tests and multi-instance rate limit
  behavior (needs PostgreSQL and Redis).
