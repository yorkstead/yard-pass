# 001 Tasks (Reconciled with 4-Mode `APP_MODE` Refactor on `main`)

- [x] T1 `src/config/runtime.ts` (`APP_MODE` 4-mode refactor) + tests (`tests/runtime-config.test.ts`)
- [x] T2 Fictional data cleanup (R1) and `scripts/check-fictional-data.ts`
- [x] T3 Schema columns + reset/seed (`src/db/schema.ts`, `src/db/seed.ts`)
- [x] T4 `src/lib/demo-cookie.ts` cookie sign/verify, `SESSION_SECRET` required in non-local modes
- [x] T5 `src/db/reset-demo.ts` create/delete/purge with ordered deletes, in a transaction
- [x] T6 `POST /api/demo/session`
- [x] T7 Tenant/yard scoping across API routes
- [x] T8 `POST /api/demo/reset` with cooldown
- [x] T9 UI bootstrap, Reset button with confirm, localStorage clear
- [x] T10 Abuse limits (R5): settings lockdown, upload auth and 5 MB, media prefix check, session rate limit
- [x] T11 `typecheck`, `test`, `verify` scripts; route and unit tests (`bun run verify` passes)
- [ ] T12 Live demo verification on `yard-pass.yorkstead.com` (R2, `APP_MODE=public-demo`, T019 light/dark/print check)
