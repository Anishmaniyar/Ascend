# Prisma Migration Reconciliation Report

Date: 2026-12-25

## Root cause of P3009

The Neon database has an earlier successful migration (`20260720030151_init_database`) that created all base objects, including the `AuthProvider` enum and the `auth_accounts` table. Our repository's migration history starts with `20261224000000_init`, which is a full initial migration that recreates all of those objects. When `migrate deploy` runs on Neon, it tries `CREATE TYPE "AuthProvider"` and fails with `42710: type "AuthProvider" already exists`.

The failed migration left a row in `_prisma_migrations` with `finished_at` unset. The password migration (`20261225000000_add_password_auth`) never ran, so `users.password_hash` is missing in production. That missing column causes the login 500.

## Why AuthProvider already existed

The previous Google OAuth implementation created `AuthProvider` (value `GOOGLE`) and the `auth_accounts` table. The current schema still defines `AuthProvider` and `AuthAccount` because the email/password flow keeps the auth-accounts model. No schema change removed them, so they remain valid and must not be dropped.

## Partial migration

The failed migration (`20261224000000_init`) did not execute any SQL before stopping because its first statement (`CREATE TYPE "AuthProvider"`) failed. No partial objects were created by it. The base objects all come from the earlier `20260720030151_init_database` migration.

## Recovery strategy (Scenario A)

The failed migration is a duplicate initial migration. The correct recovery is non-destructive:

1. Verify the Neon schema contains every object declared in `20261224000000_init` (tables, enums, indexes, foreign keys). This requires read-only inspection of Neon (credentials needed).
2. Mark `20261224000000_init` as applied without re-running its SQL, because all of its operations are already reflected in the database.
3. Run `migrate deploy` to apply only `20261225000000_add_password_auth`.

This keeps the historical migration intact, adds no destructive operations, and preserves all existing data.

## Files changed

- No migration SQL files changed. `20261224000000_init` remains the baseline for fresh databases. `20261225000000_add_password_auth` remains the incremental password migration.
- `apps/api/scripts/verify-production.mjs` added for read-only verification.

## Local verification

- Fresh database (`ascend_fresh`) created via Docker Postgres.
- `npm --prefix apps/api run db:migrate` applied both migrations successfully.
- `prisma migrate status` reports "Database schema is up to date!".
- `prisma validate` and client generation succeed.
- Unit tests: 60/60 pass. Integration tests: 112/112 pass.

## Neon recovery commands (run with your credentials, never commit them)

Set in `apps/api/.env` or the shell:

```
DB_DRIVER=neon
DATABASE_URL=<neon pooled url>
DIRECT_URL=<neon direct url>
```

Then:

```
# 1. Confirm target (read-only)
node apps/api/scripts/verify-production.mjs

# 2. Resolve the failed baseline migration as applied (only after confirming
#    every object in 20261224000000_init exists in Neon)
npm --prefix apps/api run prisma -- migrate resolve --applied 20261224000000_init

# 3. Deploy the pending password migration
npm --prefix apps/api run db:migrate

# 4. Verify
node apps/api/scripts/verify-production.mjs
```

Note: `prisma migrate resolve` is not a package script. Add one or invoke npx directly:

```
npx --prefix apps/api prisma migrate resolve --applied 20261224000000_init --config apps/api/src/config/prisma.config.js
```

## Remaining issues

1. Neon credentials are not available in this environment, so the resolve and deploy steps could not be executed or verified here.
2. The obsolete Google OAuth objects (`AuthProvider` enum, `auth_accounts` table) are retained by design; the current schema still uses them. No data was changed.
3. Before running production migrations, create a Neon restore point/backup if your plan supports it.