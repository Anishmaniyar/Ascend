# Version 1 Documentation — Foundation

Version 1 documents the original Ascend foundation: the product scope, the two-app architecture, the core practice/test domain, and the decisions that shaped the codebase. These documents are retained for rationale and context; the current system is described in [`../version-2/`](../version-2/README.md).

## Documents

1. [`01-product-overview.md`](01-product-overview.md) — the problem, users, journeys, scope, and domain vocabulary.
2. [`02-system-design-and-architecture.md`](02-system-design-and-architecture.md) — system context, containers, request lifecycle, data model, security, caching, and background processing.
3. [`03-features-and-implementation.md`](03-features-and-implementation.md) — module and route reference, frontend map, and implementation conventions.
4. [`04-engineering-decisions.md`](04-engineering-decisions.md) — four foundational decisions with problem, challenge, decision, rationale, tradeoffs, and verification.

## Version scope

Version 1 established:

- A relational PostgreSQL model for identity, curriculum, questions, sessions, attempts, contests, community, badges, and operational records.
- An Express REST API with modular feature boundaries and Zod validation.
- A Next.js learner and administrator interface.
- Server-authoritative practice and test session behavior, including scoring, timing, idempotent submissions, and XP.
- Session security based on short-lived JWT access tokens and hashed opaque refresh tokens.
- A permission catalog and role checks for learner and administrator capabilities.
- A content pipeline with draft/approved lifecycle and safe importers.

Version 2 hardening, deployment, testing, observability, and operational changes are documented separately so this baseline remains a clean reference for the original design.
