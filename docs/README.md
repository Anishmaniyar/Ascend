# Ascend Documentation

This directory is the canonical documentation set for Ascend. It is organized by version so the current system can be understood without reading historical phase notes.

## Documentation map

| Area | Document | What it covers |
|---|---|---|
| Current version (v2) | [`version-2/README.md`](version-2/README.md) | Index and reading guide for the current system |
| Current version | [`version-2/01-version-overview.md`](version-2/01-version-overview.md) | Goals, features, scope, and status of v2 |
| Current version | [`version-2/02-architecture-and-deployment.md`](version-2/02-architecture-and-deployment.md) | Runtime topology, environments, deployment, migrations, observability |
| Current version | [`version-2/03-testing-and-quality-engineering.md`](version-2/03-testing-and-quality-engineering.md) | Test strategy, CI stages, verification matrix, quality gaps |
| Current version | [`version-2/04-engineering-decisions.md`](version-2/04-engineering-decisions.md) | Key v2 decisions with context, tradeoffs, and verification |
| Baseline (v1) | [`version-1/README.md`](version-1/README.md) | Index and reading guide for the v1 foundation |
| Baseline | [`version-1/01-product-overview.md`](version-1/01-product-overview.md) | Problem, users, journeys, and feature scope |
| Baseline | [`version-1/02-system-design-and-architecture.md`](version-1/02-system-design-and-architecture.md) | System design, data model, security, caching, queues |
| Baseline | [`version-1/03-features-and-implementation.md`](version-1/03-features-and-implementation.md) | Module and frontend implementation reference |
| Baseline | [`version-1/04-engineering-decisions.md`](version-1/04-engineering-decisions.md) | Foundation decisions with context, tradeoffs, and verification |
| Reports | [`reports/database-and-data-display-audit.md`](reports/database-and-data-display-audit.md) | Phase 1 stabilization audit, local data counts, fixes, production blockers |
| Content evidence | [`../ascend-content/reports/content-review-report.md`](../ascend-content/reports/content-review-report.md) | Content quality findings and approval status |
| API contract | [`../swagger/openapi.yaml`](../swagger/openapi.yaml) | Machine-readable OpenAPI specification |

## How to read these docs

- Start with [`version-2/01-version-overview.md`](version-2/01-version-overview.md) to understand what the app does today.
- Read [`version-2/02-architecture-and-deployment.md`](version-2/02-architecture-and-deployment.md) before changing runtime, environment, migration, or deployment behavior.
- Read [`version-2/03-testing-and-quality-engineering.md`](version-2/03-testing-and-quality-engineering.md) before changing test assumptions or CI.
- Use [`version-1/`](version-1/README.md) for the original design rationale and foundational decisions that v2 builds on.
- Use [`reports/`](reports/) for point-in-time investigation evidence, not as a substitute for the versioned docs.

## Source-of-truth conventions

- Code is authoritative: `apps/api/src`, `apps/api/prisma/schema.prisma`, `apps/web/src`, `tests/`, `.github/workflows/`, and `swagger/openapi.yaml`.
- This documentation describes what is implemented and verified. Planned or blocked work is explicitly labelled.
- Email/password authentication is the only implemented sign-in method. Google OAuth is not implemented.
- Never include real credentials, database URLs, or user data in documentation, reports, logs, or commits.
- Questions must be explicitly approved before import. Automated scripts never bulk-promote `DRAFT` content.
- Version 1 documents the foundation; version 2 documents the current hardened system and supersedes phase-based notes.
