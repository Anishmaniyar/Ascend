# Ascend

Aptitude preparation platform for placement and interview prep. REST API (Express 5) + Next.js frontend, backed by PostgreSQL via Prisma.

## Layout

```
apps/api   # Express 5 + Prisma 7 REST API (ESM)
apps/web   # Next.js 15 frontend
docker/    # Modular Docker Compose stack
docs/      # v1 / v2 documentation
tests/     # unit / integration / load
swagger/   # OpenAPI specification
```

## Quick start (Docker)

```bash
cp docker/.env.example docker/.env   # fill JWT + Google secrets
npm run docker:up                   # postgres + api + web + worker + obs
```

- API: http://localhost:5000 (health: /health/ready)
- Web: http://localhost:3001
- Prometheus: http://localhost:9090
- Grafana: http://localhost:3000

Stop: `npm run docker:down`. Logs: `npm run docker:logs`.

## Run apps directly

```bash
npm run install:all
cp apps/api/.env.example apps/api/.env
npm run db:push && npm run db:seed
npm run dev:api      # terminal 1
npm run dev:web      # terminal 2
```

## Tests

```bash
npm run test:unit
npm run test:integration
npm run test:api      # legacy DB-backed suite in apps/api/test
npm test              # unit + integration
```

## Documentation

- `docs/v1/` — current version overview and engineering decisions.
- `docs/v2/` — next version (planning).
- `swagger/openapi.yaml` — API specification.

## Tech stack

Node.js 24 · Express 5 · Prisma 7 · PostgreSQL · Redis · Next.js 15 · Docker · Prometheus/Grafana.
