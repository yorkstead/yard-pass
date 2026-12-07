# 002 Tasks

Phase A
- [ ] A1 Drizzle migrations folder + `db:migrate:check`; remove request-time DDL
- [ ] A2 zod env validation per runtime mode
- [ ] A3 `lib/settlement.ts` pure module + table-driven tests
Phase B
- [ ] B1 cents/decimal columns migration with backfill and rollback note
- [ ] B2 timestamptz migration for signed/locked/return dates
Phase C
- [ ] C1 ADR for auth provider (Brandon approves)
- [ ] C2 users, memberships, hashed PIN, session cookie, lockout
- [ ] C3 `src/db/scoped.ts` and cross-tenant tests on every route
- [ ] C4 token hashing and expiry for customer sign-off
Phase D
- [ ] D1 private bucket, presigned/own-tenant media route, magic-byte check, EXIF strip, size caps
- [ ] D2 photo metadata table with sha256
Phase E
- [ ] E1 `audit_events` append-only + app role grants
- [ ] E2 immutability guard for locked check-ins + test
- [ ] E3 snapshot hash + `GET /api/checkins/:id/verify`
Phase F
- [ ] F1 `docs/delivery/*` files listed in R7
- [ ] F2 equipment CSV importer and data export scripts
- [ ] F3 dry run on throwaway infrastructure; record evidence in `docs/handoffs/CURRENT.md`
