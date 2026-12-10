# 001 Demo hardening

Status: Draft for Brandon's approval. Implementer: OpenCode `developer`, reviewed by `reviewer`. Audit: `docs/audit-2026-12-06.md`.

## Goal
The public demo at yard-pass.yorkstead.com can be handed to any prospect without leaking Yorkstead's real contact details, without one visitor seeing or breaking another visitor's data, and with a Reset that is safe.

## Non-goals
Real customer auth, private photo storage, money-math changes, and migrations tooling (spec 002). No analytics, no advertising identifiers, no email sending.

## Requirements

### R1. Neutral fictional data
- No occurrence of the retired real business phone numbers anywhere in the repo (source, seeds, fixtures, docs, certificate fallbacks). The scanner constructs these values from string fragments so they do not appear in the repository.
- All fictional phone numbers use the reserved range `NNN-555-0100` to `NNN-555-0199`. Fix `lib/sample-data.ts`, `components/NewDropOffModal.tsx:17`, `lib/yard-store.ts`, `components/ReturnSettlementCertificate.tsx:67`.
- Demo yard email uses `example.com` (for example `counter@example.com`). Customer emails in samples use `example.com`/`example.org`.
- Rename the demo yard to a clearly fictional name, `Example Yard Rentals (Demo)`, and slug `example-yard-demo`. Keep the Lakewood-style fictional address but with a made-up street number.
- Add `scripts/check-fictional-data.ts` that fails when a retired or real number is found, or a phone-like `NNN-NNN-NNNN` outside 555-01xx appears in `lib/sample-data.ts` and `src/db/seed.ts`. Wired into `bun run verify`.

### R2. Runtime mode
- New env `APP_RUNTIME_MODE` in `local | hosted_demo | client_production`, parsed once in `lib/runtime-mode.ts`. Default `local`. Vercel production for yard-pass.yorkstead.com sets `hosted_demo`.
- All demo-only behavior (per-visitor copies, Reset, demo PIN hint, "Fill Fast Demo Sign-Off") is hard-disabled unless mode is `hosted_demo` or `local`. `client_production` must return 404 from demo routes and hide demo UI. (Spec 002 builds on this.)

### R3. Per-visitor demo copies
- On first visit in `hosted_demo`, the client calls `POST /api/demo/session`. The server creates a fresh yard cloned from the seed data and sets an httpOnly, Secure, SameSite=Lax cookie `yp_demo` containing a signed payload `{ yardId, exp }` (24 h, signed with `SESSION_SECRET`, which becomes required in `hosted_demo` and `client_production`; no random per-process fallback).
- Generated ids: yard `demo-<16 hex>`; equipment, contracts, check-ins get ids prefixed with a short suffix of the yard id so global primary keys, `contract_number` UNIQUE, and `access_token` UNIQUE never collide. Access tokens are newly generated random values, not the seed constants.
- In `hosted_demo`, every API route derives `yardId` from the `yp_demo` cookie and ignores any `yardId` in the body, query, or form. No cookie means 401 with a hint to call the session route. In `local` mode the current default yard behavior remains.
- Customer approval links (`/approve`-style token routes in the sign API) keep working by token only and remain scoped to that single check-in.
- Expiry cleanup: `POST /api/demo/session` first deletes up to 25 expired demo yards (`expires_at < now()`), in one transaction each, deleting `return_check_ins`, then `rental_contracts`, then `equipment_assets`, then the yard (the RESTRICT foreign keys block a plain yard cascade). A global cap of 500 live demo yards returns 503 with a friendly message.
- Schema: add columns `is_demo boolean not null default false` and `expires_at timestamptz` to `yards`. Add as an ordered Drizzle SQL migration in `drizzle/` (generate with drizzle-kit) and keep `ensureSchemaInitialized` consistent. Include a rollback note in the PR.
- The old shared yard `yard-denver-west` is not deleted by code. In `hosted_demo` it is simply no longer reachable. Brandon decides separately whether to purge its rows.

### R4. Safe Reset
- A "Reset demo" button in the Demo Mode banner (`app/page.tsx` near line 610) with a confirm step ("This clears your changes and starts over. Other visitors are not affected.").
- `POST /api/demo/reset` requires the `yp_demo` cookie, deletes only that yard's data (same ordered delete as R3), creates a fresh clone, rotates the cookie, and returns the new workspace. It never accepts a yardId from the client. Cooldown: one reset per 10 seconds per cookie, 429 otherwise. Returns 404 outside demo modes.
- Also clears this visitor's `yardpass_*` localStorage keys and the in-memory session token on the client.

### R5. Demo abuse limits
- In `hosted_demo`: `PUT /api/yard` cannot change `pilotModeEnabled` or PINs (those inputs are ignored), so a visitor cannot lock themselves out of the walkthrough. Demo PINs remain displayed.
- `POST /api/upload` requires the demo cookie, max 5 MB, image MIME allow-list kept, key prefix `demo/<yardId>/`. Remove the base64 data-URL fallback in `hosted_demo` (return 503 if R2 is unset).
- `GET /api/media` in `hosted_demo` only serves keys under the caller's own `demo/<yardId>/` prefix, with `Cache-Control: private, max-age=3600`.
- Simple per-IP limit on `POST /api/demo/session`: 10 per hour, using an in-memory Map per instance is acceptable for the demo; note the limitation in the PR.
- Never log request bodies, signatures, or data URLs.

### R6. Verification tooling
- Add scripts: `typecheck` (`tsc --noEmit`), `test` (`bun test`), `verify` (`lint`, `typecheck`, `test`, `check:fictional`, `build`).
- Remove `eslint.ignoreDuringBuilds: true` if lint is clean after R1 to R5; otherwise record the blocking errors in the PR and leave it.
- Add unit tests for: cookie sign/verify and expiry, demo yard clone id uniqueness, `check-fictional-data`, reset cooldown. Add route tests for: demo cookie required, client yardId ignored, reset affects only the caller's yard.

## Acceptance
1. A source scan for the retired real phone numbers returns no matches (excluding `.git`).
2. Two browsers (or two cookie jars) loading the demo each get their own yard; a signature, new drop-off, or photo in one never appears in the other.
3. Reset in browser A restores A's seed state and leaves B untouched.
4. A visitor cannot change PINs or pilot mode in demo, and cannot request another yard's workspace by passing `?yardId=`.
5. `bun run verify` passes; paste output in the PR.
6. Brandon manual checks after deploy (not the developer's job): confirm `SESSION_SECRET`, `APP_RUNTIME_MODE=hosted_demo`, and R2 lifecycle rule (delete `demo/` objects older than 7 days) are set in the Vercel project and Cloudflare.

## Open questions for Brandon
- Fictional yard name: OK to use "Example Yard Rentals (Demo)"?
- Purge the old shared yard rows after rollout? (Recommended yes, since prospects may have typed real details into it.)
