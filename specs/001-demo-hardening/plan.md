# 001 Plan

1. Add `lib/runtime-mode.ts`, `lib/demo-session.ts` (sign/verify cookie, `getDemoYardId(request)`), `src/db/demo.ts` (`createDemoYard`, `deleteDemoYard`, `purgeExpiredDemoYards`) reusing `INITIAL_*` from `lib/sample-data.ts` with id remapping.
2. Schema change: `is_demo`, `expires_at` on `yards` in `src/db/schema.ts`, SQL migration in `drizzle/`, `schema.sql`, and the `CREATE TABLE`/`ALTER TABLE IF NOT EXISTS` bootstrap in `src/db/seed.ts` until spec 002 removes request-time DDL.
3. New routes `app/api/demo/session/route.ts` and `app/api/demo/reset/route.ts`.
4. Replace the `yardId` resolution in `checkins`, `contracts`, `workspace`, `yard`, `upload`, `media`, `auth/verify-pin`, `checkins/[id]/reconcile` with one helper `resolveYardId(request, body)`: demo cookie in `hosted_demo`, client value only in `local`.
5. UI: bootstrap call in `app/page.tsx`, Reset button and confirm, hide pilot toggle/PIN fields in `YardSettingsModal` when `hosted_demo`. Expose mode via a `GET /api/runtime` or a `NEXT_PUBLIC_` flag; prefer the API so the server stays authoritative.
6. Data cleanup R1 and `scripts/check-fictional-data.ts`.
7. Tooling R6 and tests.

Risks: foreign-key delete order (`rental_contracts.equipment_id` and `return_check_ins.*` use RESTRICT); Vercel serverless means in-memory rate limits are per instance (accepted for demo); existing `localStorage` data from the old shared demo must not leak into the new session (clear keys on first bootstrap).
