# Tasks: Real product foundation

**Plan:** `plan.md`. Slice A is merged. Slices B to E are implemented in this branch.

## Slice A: repo baseline (merged 2026-12-04)

- [x] T001 Review fixes committed and merged to `main`
- [x] T002 Brandon approves slice A
- [x] T003 Branch `feat/001a-repo-baseline` from `main`
- [x] T004 Search the merged code for imports of every package and file listed for removal
- [x] T005 Rename package to `yardpass`
- [x] T006 Remove unused packages
- [x] T007 Upgrade Next, `eslint-config-next`, Tailwind, `@tailwindcss/postcss`
- [x] T008 Reduce `next.config.ts`
- [x] T009 Delete `hooks/use-mobile.ts`, `src/`, `.eslintrc.json`
- [x] T010 Remove Gemini entries from `.env.example` and `metadata.json`
- [x] T011 Generate and commit `bun.lock`
- [x] T012 Unit tests for the calculation helpers
- [x] T013 Unit tests for the date helpers
- [x] T014 Add `test` and `verify` scripts
- [x] T015 Add `.github/workflows/verify.yml`
- [x] T016 Write `README.md`
- [x] T017 Write `AGENTS.md`
- [x] T018 Clean checkout verification
- [x] T019 Browser check of all four views
- [x] T020 Merged into local `main` without a PR at Brandon's request

## Slice B: persistence and money

- [x] T101 Postgres schema with versioned migrations (`lib/db/migrations/001_init.sql`)
- [x] T102 Server-only database client and migration runner (`bun run db:migrate`)
- [x] T103 Money as integer cents (`lib/domain/money.ts`)
- [x] T104 Server-side fee calculation with the rates stored on the check-in (`lib/domain/fees.ts`)
- [x] T105 Fuel billed from the contract's checkout level
- [x] T106 Return meter below the checkout meter rejected
- [x] T107 UTC storage with yard-time-zone display
- [x] T108 Tenant settings: company, address, gate label, rates, disclaimer
- [x] T109 Sample data becomes a seed script (`bun run db:seed`)
- [x] T110 Unit tests for money, fees and rounding

## Slice C: staff access

- [x] T201 Scrypt password hashing (`lib/auth/password.ts`)
- [x] T202 Opaque session tokens, only the hash is stored (`lib/auth/session.ts`)
- [x] T203 Roles `attendant` and `owner`, checked on the server (`lib/auth/guards.ts`)
- [x] T204 Tenant check on every read and write
- [x] T205 Sign-in page and sign-out
- [x] T206 Technician name taken from the session

## Slice D: photos

- [x] T301 Private storage contract (`lib/storage/photo-storage.ts`)
- [x] T302 S3-compatible driver (`lib/storage/s3.ts`)
- [x] T303 Local-disk driver for development (`lib/storage/local.ts`)
- [x] T304 Upload route with byte sniffing and a 1 MB cap
- [x] T305 Short-lived signed read URLs, no public path
- [x] T306 Four required angles, captured for this return
- [x] T307 SHA-256 and upload time recorded
- [x] T308 Damage pins shown on the customer view and the certificate
- [x] T309 No GPS or "non-alterable" claims

## Slice E: customer sign-off

- [x] T401 `/sign/[token]` route and page
- [x] T402 Token with at least 128 bits of randomness, only the hash stored
- [x] T403 Seven-day expiry, revocation on edit
- [x] T404 The page exposes one check-in and nothing else
- [x] T405 Sign or dispute, one decision per link
- [x] T406 Name, drawn signature and terms required for both link and on-glass signing
- [x] T407 Signed and disputed check-ins are immutable; corrections become a linked revision
- [x] T408 `approval_events` written for every state change
- [x] T409 Snapshot hash of readings, fees, damage and photo hashes
- [x] T410 Certificate rendered from the stored record
- [x] T411 QR code and copy link for delivery

## Verification

- [x] T501 `bun run verify` passes: typecheck, lint, unit tests, database tests, build
- [x] T502 `bun audit` clean
- [x] T503 Browser check: sign in, walkaround with four photos, damage pin, customer link, customer
      sign-off, certificate, on-glass sign-off, meter below checkout rejected
- [ ] T504 Brandon reviews the branch and merges
- [ ] T505 Production secrets and S3 bucket provisioned; production migrations run by Brandon
- [ ] T506 D4 wording confirmed with a real yard and a legal review

## Notes

- D1 to D4 answered by Brandon on 2026-12-07: S3-compatible storage, email and password sign-in, QR
  and copy link, seven-day expiry with provisional consent wording.
- The database tests skip when `DATABASE_URL` is not set, so `bun run verify` works without a
  database. CI runs them against a Postgres service container.
- The demo seed contains synthetic records only. Real names, phone numbers, emails and photos do not
  belong in this repository.
