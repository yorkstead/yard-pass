# Feature: Real product foundation

**Spec:** `specs/001-real-product-foundation/` · **Status:** Draft (2026-12-04)
**Owner gate:** Brandon approves this spec. D1–D3 and link expiry are decided; retention and consent wording (D4) must be settled before any real customer data. Brandon provisions the database, storage and secrets.
**Depends on:** the review fixes now in progress (contract-switch state carry-over, unsigned close, overwrite of signed records, walkaround edit and defaults, hardcoded certificate and dashboard text). This spec does not repeat them.

## Problem and outcome
As a yard attendant, I want a return I record to still exist tomorrow. As a contractor, I want a link that opens my return, and only mine, on my own phone. As the yard owner, I want a signed record that nobody can quietly change.

Today all data lives in React state seeded from `lib/sample-data.ts`, so a refresh loses it. The sign-off link shown in the walkaround is a placeholder, there is no `/sign` route, and "Copy Verification Link" copies the current page URL. There are no staff accounts, tests, lockfile or README.

## Scope

### Slice A: repo baseline (no decisions needed)
- Rename the package from `ai-studio-applet` to `yardpass`.
- Remove unused dependencies and AI Studio leftovers: `@google/genai`, `firebase-tools`, `@hookform/resolvers`, `class-variance-authority`, `@tailwindcss/typography`, `tw-animate-css`, `motion` (confirm each is unused first), `GEMINI_API_KEY` in `.env.example`, the Gemini capability in `metadata.json`, the `DISABLE_HMR` block in `next.config.ts`, the `picsum.photos` remote pattern, unused `hooks/use-mobile.ts`, duplicate `src/assets/`, and the redundant `.eslintrc.json`.
- Upgrade Next.js (16.5.0) and Tailwind (4.3.5) to clear the dependency audit, and make lint part of `verify` instead of being skipped.
- Commit a lockfile. Add `README.md`, `AGENTS.md`, unit tests for the calculation helpers, and one `verify` command (typecheck, lint, test, build) run in CI.

### Slice B: persistence and money
- Postgres with versioned migrations, accessed only from the server; inputs validated server-side.
- Tables: `tenants`, `users`, `equipment`, `contracts`, `check_ins`, `damage_items`, `photos`, `approval_events`. Every row below `tenants` carries `tenant_id`.
- Money is stored and computed as integer cents. The server calculates all fees and ignores client-submitted totals.
- Fuel deficit is measured from the contract's checkout level, not an assumed 100%. Returning with more fuel gives no credit.
- Each check-in stores the rates it was calculated with, so later price changes do not alter old records.
- A return meter below the checkout meter is rejected.
- Timestamps are stored in UTC and displayed in the yard's time zone.
- Company name, address, gate label, rates and disclaimer text come from tenant settings.
- Sample data becomes a seed script for local and demo use.

### Slice C: staff access
- Sign-in for yard staff with Better Auth (D2), with roles `attendant` and `owner`.
- The attendant name on a record comes from the session.
- Role and tenant checks run on the server for every read and write.

### Slice D: photos (D1)
- Private Cloudflare R2 bucket (D1), no public read, behind a storage interface with a local fake for development and CI. Staff and the matching approval link get short-lived signed URLs.
- Four required angles, taken for this return. No stock or prefilled images outside demo mode.
- JPEG, PNG or WebP, compressed on the phone, at most 1 MB each. The server records upload time and SHA-256.
- Damage pins are saved and shown on the customer view and certificate.
- No GPS or "non-alterable" claim unless a later spec implements and verifies it.

### Slice E: customer sign-off link
- Route `/sign/[token]`, no login. The token is generated on the server with at least 128 bits of randomness; only its hash is stored.
- The page exposes that one check-in's customer-facing data and nothing else.
- Links expire after 7 days (D4). Staff can revoke and reissue; editing a pending check-in revokes the old link.
- The attendant shares it by QR code or copy button (D3).
- The customer can sign or dispute with a note. One decision per link.
- Signing requires a name, a drawn signature and acceptance of the terms, for both link and on-glass signing. The "Fill Fast Demo Sign-Off" button exists in demo mode only.
- After a decision the check-in is immutable. Each state change appends an `approval_events` row; signing records a snapshot hash of fees, readings, damage items and photo hashes. Corrections create a new linked revision.
- The certificate is rendered from the stored record.

## Out of scope
- Charging cards or any payment processing. Remove "Applied to credit card on file" from the customer view until a spec covers it.
- Sending SMS or email.
- Import from or write-back to rental management systems.
- Offline capture, GPS verification, self-serve signup, billing.
- Real customer data before retention and consent wording (D4) are settled.

## Acceptance criteria
- AC1: On a clean checkout, install from the lockfile and `verify` both pass, and `bun audit` reports no high findings.
- AC2: A completed check-in is unchanged after a refresh and on a second device.
- AC3: A request with altered fee totals stores the server's calculation.
- AC4: A contract that went out at 75% and returns at 50% is billed for 25% of the tank.
- AC5: Staff of tenant A cannot read or change tenant B's records, including by guessing ids.
- AC6: A link opens only its own check-in; an expired, revoked or invalid token reveals nothing.
- AC7: Two simultaneous sign submissions produce exactly one decision.
- AC8: A signed or disputed check-in cannot be edited through any route.
- AC9: A photo URL without a valid signature is denied.
- AC10: Outside demo mode, a check-in cannot be submitted without all four photos, a meter reading and a fuel reading.

## Constraints
- Runtime modes `local`, `hosted_demo`, `pilot`. Demo shortcuts and data reset are disabled on the server in `pilot`.
- No real names, phones, emails or photos in git, fixtures, logs or screenshots.
- Tests fake storage; CI needs no real secrets.
- One PR per slice, in order A to E. Brandon merges, deploys and runs production migrations.

## Decisions for Brandon
| ID | Question | Answer | Blocks |
|---|---|---|---|
| D1 | Photo storage provider | **Decided 2026-12-04:** Cloudflare R2, private bucket with signed URLs. Keys are limited to that bucket and kept in environment settings | D |
| D2 | Staff sign-in method | **Decided 2026-12-04:** match an existing Yorkstead app. Use Better Auth with Postgres, as in `website` | C |
| D3 | Link delivery in version 1 | **Decided 2026-12-04:** QR code and copy link; SMS and email in a later spec | E |
| D4 | Link expiry, retention, consent and disclaimer wording | **Decided 2026-12-04:** links expire after 7 days; retention and wording wait for a real yard's input and possibly legal review | pilot |

## Open questions to confirm with a rental yard
- How are overtime hours counted: per rental period, per day, or per week?
- Is fuel billed by gauge fraction or by gallons pumped? Is there a minimum fee?
- Where do contracts come from today, and is manual entry acceptable for a pilot?
- Who may waive or adjust a fee, and must the reason be recorded?
- What happens operationally after a dispute?
