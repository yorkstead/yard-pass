# YardPass: agent rules

YardPass is a Yorkstead product: equipment-rental yard return check-in (meter and fuel check, photo walkaround, damage pins, customer signature, settlement certificate).

## Company context (read first)
- Business direction (Brandon, 2026-12-01): Yorkstead finds gaps where no system exists, builds one engine, and licenses semi-proprietary versions to clients one industry at a time. Do not invent pricing, commitments, or customer claims. Pricing lives in the Notion "Pricing" page, never in this repo.
- Workflow: Brandon brainstorms with the project manager, the PM writes a Spec Kit style spec under `specs/`, OpenCode implements, the PM double-checks, Brandon merges. Every gate goes through Brandon.
- Hard rule: agents never send communication outside Yorkstead. Only Brandon or Erica send.
- The only business phone is 720-460-9281. It must never appear in demo data, fixtures, or UI. Demo data uses fictional numbers in the reserved 555-0100 to 555-0199 range and `example.com` emails.
- This repo may be public: no customer names, real PII, secrets, or pricing.

## Engineering rules
- Specs live in `specs/<NNN>-<slug>/` (`spec.md`, `plan.md`, `tasks.md`). Index: `specs/INDEX.md`. Material changes need an approved spec.
- Use Bun. This is Next.js 15 App Router: read the relevant guide in `node_modules/next/dist/docs/` if present before changing framework code.
- Money is integer cents on any new code (see spec 002 for migrating existing float math).
- Server decides tenant: never trust a client-supplied `yardId` once spec 001 lands.
- Never commit `.env*` files with real values. Migrations need rollback notes.
- Before declaring work done run `bun run verify` (added by spec 001) and paste real output in the PR.
