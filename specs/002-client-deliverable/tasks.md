# 002 Tasks

Phase A
- [x] A1 Drizzle migrations folder + `db:migrate:check` (`drizzle/0001_spec002_deliverable.sql`, `scripts/migrate.ts`)
- [x] A2 zod env validation per runtime mode (`src/config/runtime.ts`)
- [x] A3 `src/lib/domain/fees.ts` pure settlement module + unit tests (`tests/fees.test.ts`)
Phase B
- [x] B1 cents columns migration with rollback note (`0001_spec002_deliverable.sql`, `src/db/schema.ts`)
- [x] B2 timestamptz columns on new auth/photo/sign/audit tables (`sessions`, `photos`, `sign_links`, `audit_events`)
Phase C
- [x] C1 ADR for auth provider (locked 2026-12-11: `scrypt` + opaque DB sessions)
- [x] C2 users, memberships, hashed PIN + 5-fail lockout, `yp_session` cookie (`src/lib/auth/*`, `/api/auth/*`, `/login`)
- [x] C3 `src/db/scoped.ts` and tenant-scoped queries (`404` on cross-tenant IDs)
- [x] C4 token hashing and expiry for customer sign-off (`src/lib/domain/tokens.ts`, `/api/checkins/[id]/link`, `/api/sign/[token]`)
Phase D
- [x] D1 private bucket, HMAC-signed `/api/media`, magic-byte check, 10 MB cap (`src/lib/photo-validation.ts`, `src/lib/r2-storage.ts`, `/api/checkins/[id]/photos`)
- [x] D2 photo metadata table with sha256 (`photos` in `src/db/schema.ts`)
Phase E
- [x] E1 `audit_events` table + append on check-in/link/sign
- [x] E2 immutability guard for locked check-ins + linked revisions (`revision_of_id`)
- [x] E3 snapshot hash + `GET /api/checkins/[id]/verify` (`src/lib/domain/snapshot.ts`, `/api/checkins/[id]/verify`)
Phase F
- [x] F1 `docs/delivery/*` files listed in R7
- [x] F2 equipment CSV importer (`scripts/import-equipment.ts`) and data export (`scripts/export-yard.ts`, `bun run export`)
- [ ] F3 dry run on throwaway infrastructure; record evidence in `docs/handoffs/CURRENT.md` *(owner-gated hosted step)*
