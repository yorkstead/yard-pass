# 002 Client deliverable

Status: Draft for Brandon's approval. Depends on spec 001 (runtime modes, `resolveYardId`, verify script). Audit: `docs/audit-2026-12-06.md`.

## Goal
A licensed YardPass instance that a real rental yard can run: real sign-in, strict tenant isolation, private photo storage, exact money math, an immutable audit trail, and a delivery pack Yorkstead can hand over. Commercial terms (license, founding discount, hosting period) live in the Notion "Pricing" page and are not stated here.

## Non-goals
Payment processing, tax calculation or advice, live ERP/QuickBooks write-backs, SMS/email providers, self-serve signup. The product stays "return record only". Not production-ready for a client until every requirement below passes.

## Requirements

### R1. Authentication and roles
- Mode `client_production` disables all demo code paths (404 on `/api/demo/*`, no PIN hint, no "Fill Fast Demo Sign-Off", no seed data).
- Replace shared PINs with per-user accounts. Recommended: Neon Auth or Better Auth with email + password (decision recorded in an ADR in `docs/adr/`; implementer proposes, Brandon approves). Roles: `yard_tech`, `counter_manager`, `owner`. Yard techs may still sign in fast on a shared tablet via a per-user PIN stored hashed (argon2id or scrypt), never plaintext, with lockout after 5 failures.
- Server-side session (httpOnly cookie), not a bearer token kept in React memory. `SESSION_SECRET`/auth secret required at boot or the app refuses to start.
- Remove `tech_pin`/`manager_pin` plaintext columns after migrating users; never return PINs or hashes to the browser (`includePins` removed).

### R2. Tenant isolation
- Introduce `memberships(user_id, yard_id, role)`. Every query on equipment, contracts, check-ins, uploads, and media is scoped by the session's `yard_id`, enforced in one data-access layer (`src/db/scoped.ts`), not repeated per route. Client-supplied `yardId` is never read.
- Test: user of yard A gets 404 (not 403) for any id belonging to yard B across every route.
- Customer sign-off stays zero-login by unguessable token, scoped to one check-in, single decision, token stored hashed, expiring (default 14 days, configurable).

### R3. Private photo storage
- R2 bucket is private. Remove `R2_PUBLIC_URL` use. Uploads require a session and go to `yards/<yardId>/<checkInId>/...`. Reads use short-lived presigned URLs (5 min) issued only after a tenant check, or a media route that checks the tenant and sets `Cache-Control: private`. The customer sign page can read only photos of its own check-in via the token.
- Magic-byte image validation, 10 MB cap, EXIF GPS stripped on upload. No base64 data-URL fallback in production: if storage is down the upload fails visibly and the tech can retry (keep the offline queue in `OfflineIndicator`).
- Each photo row stores key, sha256, size, mime, uploader, timestamp.

### R4. Exact money and meters
- Store money as integer cents (`*_cents bigint`), gallons and hours as integer thousandths or `numeric` handled by a decimal library (`decimal.js` or bigint math). No `Number()` arithmetic on money. Migration converts existing `numeric` columns losslessly and has a rollback note.
- Settlement calculation moves to a pure module `lib/settlement.ts` with table-driven tests (full tank, empty tank, exact overage boundary, zero overage, rounding half-up to the cent, damage total). The server is the only authority; client-submitted totals are ignored.

### R5. Immutable audit trail
- Once a check-in is signed (`isLocked`), line items, totals, and photos cannot change (DB trigger or guarded update plus test).
- Append-only `audit_events(id, yard_id, check_in_id, actor, event, payload_json, created_at)` row on every state change: created, photo added, damage pinned, sent for sign-off, signed (with SHA-256 snapshot hash of the canonical record), reconciled. No update or delete grants for the app role.
- Certificate shows the snapshot hash; a `GET /api/checkins/:id/verify` recomputes and compares it.
- Timestamps stored as `timestamptz`, not formatted strings (`signed_at`, `locked_at`, `return_date` are strings today).

### R6. Migrations and environments
- Ordered Drizzle migrations in `drizzle/` replace request-time `CREATE TABLE IF NOT EXISTS`. `bun run db:migrate:check` fails CI if the schema and migrations differ. Rollback note per migration.
- Env validation at boot (zod) per mode. Separate Neon project or branch and separate R2 bucket per client. Demo and client data never share a database.
- Security headers, rate limits on auth and public sign endpoints, structured logs without PII, `/api/health` returns no server detail beyond ok/not ok.

### R7. Delivery pack (`docs/delivery/`)
- `README-handoff.md`: what the client receives (their own Vercel project, Neon project, R2 bucket, domain), who holds each credential, how the client takes ownership.
- `runbook.md`: deploy, env vars (names only, no values), rotate secrets, restore from a Neon branch/snapshot, rollback a deploy, what to do when photo upload fails.
- `onboarding-checklist.md`: yard profile fields (name, address, phone, email, fuel prices, overtime rate, disclaimer text, equipment list CSV import), first-user creation, logo upload, tablet install (PWA), test return walk-through.
- `import-equipment.csv` template and an importer script with validation errors per row.
- `acceptance-test.md`: the signed-off script the client runs before go-live (return with overage, return with damage, customer sign-off by link, certificate verify).
- `data-export`: `bun run export -- --yard <id>` produces CSV of contracts and check-ins plus a photo manifest, so the client can leave with their data.
- `license-and-disclaimer.md`: placeholder only, filled by Brandon; no pricing or legal claims written by agents. The certificate disclaimer text is tenant-configurable and carries the existing "not legal or tax advice" stance.
- Support/known limits page: single yard per tenant in v1, no payments, no ERP write-back.

## Acceptance
1. All of R1 to R6 covered by automated tests; `bun run verify` and `bun run db:migrate:check` pass.
2. A fresh client environment can be created from `docs/delivery/` alone in under one hour by following the runbook (Brandon or reviewer validates once on a throwaway project).
3. Security review pass by the `reviewer` agent: no plaintext secrets, no cross-tenant read, no public photo URL.
4. Brandon approves each gate: ADR for auth, first client deployment, any production migration.

## Decisions (locked 2026-12-11)
- **Auth provider:** Hand-rolled `scrypt` passwords + opaque DB sessions / signed HTTP-only cookies (standard across Yorkstead products; port Slices B–E logic from `feat/001b-real-product-foundation` onto `main`, then archive `001b`).
- **Yard scope:** Single yard per client in v1.
- **Hosting ownership:** Yorkstead-owned hosting during the 12-month guaranteed period, with export & self-host handover option.
- **Domain rules:** Keep yard domain rules provisional until a real rental-yard pilot confirms them.
