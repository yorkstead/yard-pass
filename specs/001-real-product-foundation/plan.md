# Plan: Real product foundation

**Spec:** `spec.md` · **Status:** Implemented (2026-12-07). Slices A to E are in the tree.
**Decisions:** D1 S3-compatible object storage · D2 email and password · D3 QR code and copy link ·
D4 seven-day expiry, indefinite retention, provisional consent wording.

## Slice A: repo baseline

Done and merged on 2026-12-04 (see the notes in `tasks.md`).

## Slice B: persistence and money

- `lib/db/migrations/001_init.sql` holds the schema: tenants, users, sessions, equipment, contracts,
  check_ins, photos, damage_items, sign_links, approval_events. Every table below `tenants` carries
  `tenant_id`.
- `lib/db/client.ts` is the only way to reach Postgres. `lib/db/migrate.ts` applies migrations in
  order and records them in `schema_migrations`.
- Money is integer cents. `lib/domain/fees.ts` calculates fuel, hours and damage on the server.
- Each check-in stores the rates it was calculated with, so a later price change cannot alter it.
- Fuel is billed from the contract's checkout level. A return meter below checkout is rejected.
- Timestamps are stored in UTC (`timestamptz`) and formatted in the yard's time zone.

## Slice C: staff access

- `lib/auth/password.ts` hashes with scrypt. `lib/auth/session.ts` issues opaque session tokens and
  stores only their hash.
- `lib/auth/guards.ts` provides `requireSession`, `requireRole` and the tenant scope. Every query in
  `lib/db/repo/` filters on the caller's tenant id.
- The technician name on a record comes from the session, not from the browser.

## Slice D: photos

- `lib/storage/` holds the storage contract. `s3.ts` is the S3-compatible driver used in hosted demo
  and pilot. `local.ts` keeps a private directory outside `public/` for local development.
- Photos are uploaded through `POST /api/check-ins/[id]/photos`, which checks the type by its bytes,
  caps the size at 1 MB and records the SHA-256 and upload time.
- Reads go through short-lived signed URLs. There is no public photo path.
- Damage pins are stored per photo and shown on the customer view and the certificate.
- No GPS and no "non-alterable" claim anywhere in the interface.

## Slice E: customer sign-off

- `/sign/[token]` is the customer page. The token is 256 bits of randomness; only its SHA-256 hash
  is stored.
- A link is valid for seven days, is revoked when the check-in is edited, and stops working the
  moment a decision is recorded.
- The customer signs or disputes. One decision per link, enforced in a transaction with a row lock.
- A decision stores a snapshot hash of the readings, the fees, the damage items and the photo hashes.
- The certificate is rendered from the stored record.
- Delivery is a QR code plus a copy button. SMS and email are out of scope.

## Deliberate omissions

- No card charging and no "applied to credit card on file" copy.
- No SMS or email sending.
- No rental-system integration.
- No GPS capture and no offline mode.
