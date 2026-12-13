# YardPass — Project Status

## Current Milestone: Single-Repo 4-Mode Architecture & Spec 001 Hardening
- [x] Step 1: Clean stale cache, install `zod` & `@neondatabase/serverless`, merge `AGENTS.md`, fix `.env.example`, create `spec.md` & `STATUS.md`
- [x] Step 2: Migrate `app/`, `components/`, `lib/`, `hooks/` into `src/` and update `tsconfig.json` (`@/*` -> `./src/*`)
- [x] Step 3: Build `src/config/runtime.ts` and `src/config/branding.ts` with Zod validation and config-driven branding/terminology
- [x] Step 4: Implement dual Neon/Postgres Drizzle driver in `src/db/index.ts` and refactor `src/db/seed.ts` & `/api/health`
- [x] Step 5: Create guarded `src/db/reset-demo.ts` (per-visitor + shared demo isolation, `DemoModeDisabledError`)
- [x] Step 6: Build `src/lib/photo-storage.ts` (`r2 | local | disabled`) and harden all API routes with Zod validation, tenant scoping, and `403` demo guards
- [x] Step 7: Wire config-driven branding, demo session bootstrap, and confirmed Reset Demo button in UI components
- [x] Step 8: Add unit/route tests, clean `next.config.ts`, run `bun run verify`, and commit locally

## Spec 002 (Client Deliverable — Slices B–E Ported)
- [x] Auth architecture: hand-rolled `scrypt` passwords + optional hashed PIN (5-fail lockout) + opaque `yp_session` DB sessions (`src/lib/auth/*`, `/api/auth/*`, `/login`)
- [x] `memberships` table & centralized `src/db/scoped.ts` tenant isolation layer
- [x] Integer-cent money columns (`*_cents`) and pure `src/lib/domain/{money,fees,tokens,snapshot}.ts` modules
- [x] Private photo storage (`CacheControl: private, max-age=0, no-store`, magic-byte check, 10 MB cap, HMAC-signed `/api/media`, `/api/checkins/[id]/photos`)
- [x] Hashed `sign_links`, linked revisions (`revision_of_id`), `audit_events`, `/sign/[token]`, and `GET /api/checkins/[id]/verify`
- [x] Ordered Drizzle migration (`drizzle/0001_spec002_deliverable.sql`), `db:migrate:check`, `scripts/migrate.ts`, and `docs/delivery/` handoff pack

## Next Step
Owner checks Cloudflare R2 `AccessDenied` token on `POST /api/upload`, purges `yard-denver-west`, and runs `bun run db:migrate` when provisioning the first client yard.

## Handoff Notes
- Never commit `.claude/`, `.codex/`, or `.env.local`.
- Never run `drizzle-kit push`, `drizzle-kit migrate`, `drizzle-kit drop`, or live DB reset/seed commands without explicit confirmation.
- `bun run clean` (`next clean`) is not a valid Next.js 15 CLI command; clear `.next` with `rm -rf .next` before `tsc --noEmit` if stale route types exist from another branch.
- `bun run db:migrate:check` (2 migrations) and `bun run verify` (`lint`, `typecheck`, `test` **27 pass / 0 fail** across 10 files, `check:fictional`, `build`) passed cleanly on `feat/002-client-deliverable-slices-b-e`.
