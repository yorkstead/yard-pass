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

## Queued Follow-Up: Spec 002 (Client Deliverable)
- [ ] Auth architecture: hand-rolled `scrypt` passwords + opaque DB sessions / signed HTTP-only cookies (decided 2026-12-11, replacing PIN-only auth; port from `feat/001b-real-product-foundation` Slices B–E into Spec 002)
- [ ] `memberships` table & centralized `src/db/scoped.ts` tenant isolation layer
- [ ] Integer-cent money columns (`*_cents bigint`) and pure `lib/settlement.ts` calculation module
- [ ] Append-only `audit_events` table, `timestamptz` timestamps, and `GET /api/checkins/:id/verify`
- [ ] Ordered Drizzle migrations (`drizzle/`), `db:migrate:check`, and `docs/delivery/` handoff pack

## Next Step
Verify live demo on `yard-pass.yorkstead.com` (R2, `APP_MODE=public-demo`, light/dark/print T019 check), then start Spec 002 (porting Slices B–E from `feat/001b-real-product-foundation` onto `main` using hand-rolled `scrypt` + opaque DB sessions).

## Handoff Notes
- Never commit `.claude/`, `.codex/`, or `.env.local`.
- Never run `drizzle-kit push`, `drizzle-kit migrate`, `drizzle-kit drop`, or live DB reset/seed commands without explicit confirmation.
- `bun run clean` (`next clean`) is not a valid Next.js 15 CLI command; clear `.next` with `rm -rf .next` before `tsc --noEmit` if stale route types exist from another branch.
- `bun run verify` (`lint`, `typecheck`, `test`, `check:fictional`, `build`) passed cleanly after all edits (16 tests passing across 5 files, 0 lint errors, 0 TS errors).
