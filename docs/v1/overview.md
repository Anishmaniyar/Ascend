# Ascend v1 — Overview

## What v1 is

Ascend v1 is a backend-first aptitude preparation platform for placement and interview prep.
It exposes a REST API (Express 5) with a Next.js frontend, backed by PostgreSQL via Prisma.

## What is built

- Content: Topics → Subtopics → Questions (with options), Sheets, Company sheets.
- Practice: practice sessions, attempts, completion, results review.
- Users: profile, stats, history, heatmap, skills, recommendations, progress.
- Community: discussions, contests, leaderboard, badges.
- Admin: CRUD for topics, subtopics, questions; sheets; contests.
- Auth: Google OAuth only, JWT access + opaque refresh cookie, RBAC (permission-based).
- Ops: health probes, Prometheus metrics, structured logging with request correlation.
- Infra: modular Docker Compose stack (Postgres, Redis, API, Web, Worker, Prometheus, Grafana).

## How it works

- Layered: Controller → Service → Repository → Prisma → PostgreSQL.
- Every write route runs: authenticate → requirePermission → validate (zod) → controller.
- Performance is derived from attempts/sessions on read; no summary tables.
- Background work (badge evaluation, email, notifications) runs via Redis queues and a worker.
