# Ascend — Feature Status Audit (Phase 01)

Date: 2026-12-24. No implementation changes were made for this audit.

## Summary

Ascend has a solid backend core: Google OAuth, permission-based RBAC, content CRUD, practice sessions and attempts, results, profile analytics, badges, leaderboard, discussions, contests (registration), and company sheets. The frontend is mostly wired to real APIs, but the dashboard still uses mock data in many components, the admin UI is missing, and contest taking/scoring is not implemented. Several backend endpoints are currently broken because they require permissions that are not in the catalog.

## Feature status table

| Feature | Frontend | Backend | Database | Tests | Status | Remaining work |
|---|---|---|---|---|---|---|
| Google OAuth login | Done | Done | Done | Partial | Complete | None |
| JWT access + refresh cookie | Done | Done | Done | Partial | Complete | None |
| Permission-based RBAC | Done | Done | Done | Done | Complete | None |
| Dashboard | Partial (mocked widgets) | Done | Done | Partial | Partial | Wire widgets to real APIs; remove mock imports |
| Profile read/update | Done | Done | Done | Done | Complete | None |
| Topics and subtopics | Done | Done | Done | Done | Complete | None |
| Question bank | Done | Done | Done | Done | Complete | Verify solution hiding by role |
| Practice sessions | Done | Done | Done | Done | Complete | None |
| Test mode | Done | Done | Done | Partial | Complete | None |
| Question navigation | Done | Done | n/a | Partial | Complete | None |
| Answer evaluation | Done | Done | Done | Done | Complete | None |
| Results review | Done | Done | Done | Done | Complete | None |
| Practice history | Done | Done | Done | Done | Complete | None |
| Progress tracking | Done | Done | Done | Done | Complete | None |
| Streaks | Done (mocked in card) | Done | Done | Done | Partial | Wire StreakCard to real heatmap data |
| XP and badges | Done | Done | Done | Done | Complete | Verify XP award endpoints (currently broken) |
| Company listings | Done | Done | Done | Partial | Complete | Fix permission name mismatch |
| Company preparation sheets | Done | Done | Done | Done | Complete | None |
| Company-specific questions | Done | Done | Done | Partial | Complete | None |
| Company mock assessments | Done | Partial | Done | Partial | Partial | Verify attempt evaluation and progress |
| Leaderboards | Done | Partial (XP endpoints broken) | Done | Partial | Partial | Fix xp:award/xp:rebuild permissions |
| Achievements | Done | Done | Done | Done | Complete | None |
| Contests list/detail | Done | Done | Done | Done | Complete | None |
| Contest registration | Done | Done | Done | Done | Complete | None |
| Contest participation | Missing | Missing | Missing | Missing | Missing | Implement contest taking and scoring |
| Contest results | Missing | Missing | Missing | Missing | Missing | Implement after participation |
| Discussions | Done | Done | Done | Done | Complete | None |
| Comments | Done | Done | Done | Partial | Complete | None |
| Replies | Done | Done | Done | Partial | Complete | None |
| Likes | Done | Done | Done | Partial | Complete | None |
| Moderation | Missing | Missing | n/a | Missing | Missing | Add moderation tools |
| Topic management (admin) | Missing | Done | Done | Partial | Partial | Build admin UI |
| Subtopic management (admin) | Missing | Done | Done | Partial | Partial | Build admin UI |
| Question management (admin) | Missing | Done | Done | Partial | Partial | Build admin UI |
| Option management (admin) | Missing | Done | Done | Partial | Partial | Build admin UI |
| Company sheet management (admin) | Missing | Done | Done | Partial | Partial | Build admin UI |
| Badge management (admin) | Missing | Partial | Done | Partial | Partial | Badge CRUD not exposed |
| Content validation | Partial | Done | Done | Partial | Partial | Frontend form validation gaps |
| Administrative permissions | Done | Done | Done | Done | Complete | None |
| Queues (badge/email/notification) | n/a | Done | Done | Partial | Needs verification | Confirm real email delivery |
| Redis cache | n/a | Partial | n/a | Missing | Needs verification | Confirm cache is used and effective |
| Health probes | n/a | Done | n/a | Partial | Complete | None |
| Prometheus metrics | n/a | Done | n/a | Missing | Complete | None |
| Docker stack | n/a | Done | Done | Missing | Complete | None |
| CI/CD | Missing | Missing | n/a | Missing | Missing | Add pipeline |
| Frontend tests | Missing | n/a | n/a | Missing | Missing | Add component/integration tests |
| Load tests | Missing | n/a | n/a | Missing (placeholder) | Missing | Replace placeholder with real load test |

## Backend audit findings

- Broken permission references (return 500 on authorization): `contests:admin` (6 uses), `practice:update` (1 use), `xp:award` (1 use), `xp:rebuild` (1 use). These permissions are not in the catalog.
- `company` admin endpoints reuse `contests:admin` instead of a dedicated `companies:*` or `contests:*` admin permission.
- Pagination is inconsistent: only questions, company, and analytics repositories support skip/take; most list endpoints return all rows.
- No visible transaction wrappers in services; concurrent attempt submission relies on DB unique constraint (good), but multi-write flows (sheet question sets) are not atomic.
- Potential N+1 in topics listing if subtopics/questions are loaded per row; needs query review.
- Most services use try/catch and throw AppError; global error handler maps Prisma errors. Unhandled errors mostly covered.
- Validation is Zod-based and consistent on write routes. Read routes rarely validate query params.
- Response structure is consistent: `{ success, message, data }`.

## Frontend audit findings

- Mock data still imported in dashboard components: WelcomeHeader, StreakCard, SkillsOverview, RecommendedTopics, RecentDiscussions, PracticeHistoryList, PerformanceCard, DashboardSidebar, DashboardBadges, DailyGoal, ContinueCard, CompanySheetsGrid.
- Marketing pages use mock landing/leaderboard/contests data (acceptable for marketing, but must not be labeled as live data).
- Admin route directories contain only `.gitkeep` files; no admin UI is implemented.
- Loading, empty, and error states exist on dashboard and several pages; consistency varies.
- Route protection relies on auth layout; needs verification for all protected routes.
- No frontend tests exist.

## Prioritized issue list

### P0 — Critical correctness, security, data integrity

1. Fix unknown permissions (`contests:admin`, `practice:update`, `xp:award`, `xp:rebuild`) so affected endpoints stop returning 500.
2. Verify question solutions are not leaked to non-admin users on read endpoints.
3. Make sheet question-set updates atomic (transaction) to avoid partial writes.
4. Verify attempt submission concurrency handling under load.

### P1 — Important incomplete product workflows

5. Wire dashboard widgets to real backend data and remove mock imports.
6. Build admin UI for topic/subtopic/question/option/sheet management.
7. Implement contest participation and scoring, then contest results.
8. Add moderation tools for discussions.
9. Add badge management (admin).

### P2 — Reliability, observability, performance, maintainability

10. Add CI pipeline to run unit, integration, and API tests.
11. Replace `db push` in deploy with versioned migrations.
12. Add pagination and sorting to all list endpoints.
13. Review and fix N+1 queries in topic and leaderboard reads.
14. Confirm Redis cache usage and effectiveness; document or remove.
15. Confirm email/notification queue delivery with a real provider.
16. Add missing indexes based on query patterns.
17. Clean stray files (`test-bullmq.js`, `test-output*.txt`).

### P3 — Enhancements and optional improvements

18. Add frontend tests (component and integration).
19. Replace load test placeholder with a real load test.
20. Add accessibility review and fixes.
21. Add contest analytics verification and documentation.
22. Improve empty/error state consistency across pages.

## Completion condition

This audit provides a verified picture of the existing system and an ordered list of remaining work. Major implementation should start from P0 items.