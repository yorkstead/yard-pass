# Yorkstead Systems — Single-Repo Agent Rules

## Operating Model & Role Boundaries
- **Brandon York (Owner):** Sole owner of scope, approvals, PR merges, and production deployment authorization. Any material deviation from approved direction or specifications requires explanation and Brandon's approval.
- **ChatGPT (Product & Architecture Partner):** Collaborates with Brandon in dedicated project environments on product discovery, architecture, and Markdown handoffs; may provide architecture and acceptance review on request.
- **Antigravity — Gemini Neon Orchestrator (Engineering):** Discusses the ChatGPT Markdown handoff with Brandon, prepares and owns the final specification set (`spec.md`, `STATUS.md`, and `specs/<NNN>-<slug>/`), delegates implementation, owns engineering review of all PRs (delegating independent code review when warranted), and presents validated PRs to Brandon.
- **Delegated Coding & Review Workers (Claude Code, Codex, OpenCode):** Execute delegated tasks or independent code reviews under `AGENTS.md` and `STATUS.md` without owning specifications, engineering delegation, or PR approval.
- **Claude (Business Operations):** Manages business operations, communications, scheduling, prospecting, and business automations. May collect engineering requests and monitor operational health, but does **not** own specifications, engineering delegation, or PR approval.

## Handoff-to-Spec-to-PR Workflow
1. **Start from a ChatGPT Markdown handoff:** Use this repository's actual conventions (`spec.md`, `STATUS.md`, and `specs/<NNN>-<slug>/` indexed in `specs/INDEX.md`); do not invent a second Spec Kit workflow.
2. **Finalize approved specifications:** Antigravity's orchestrator discusses the handoff with Brandon and prepares the final specification set before implementation.
3. **Implement on a short-lived feature branch:** Never commit directly to `main`. Execute ONE unchecked task at a time from `STATUS.md`.
4. **Validate at exact head:** Run `bun run verify` (`lint`, `typecheck`, `test`, `check:fictional`, `build`) and record exact-head evidence.
5. **Engineering review & owner gate:** Antigravity's orchestrator owns engineering review (delegating independent code review when warranted; ChatGPT may review architecture and acceptance on request) and opens a reviewable PR. Brandon is the sole merge and production deployment gate.

## START Protocol (Every Session)
1. Read `spec.md` and `STATUS.md`.
2. Run `git status` and verify the active branch (use a short-lived feature branch; never commit directly to `main`).
3. Execute ONE unchecked task at a time from `STATUS.md`.

## Stack & Single-Repo Architecture
- **Runtime & Package Manager:** Always use `bun` and `bunx` (never `npm`, `yarn`, or `pnpm`).
- **Framework:** Next.js latest (App Router with `src/`), strict TypeScript (`no any`), Tailwind CSS. Default to Server Components; validate all mutations with Zod.
- **Target Architecture Files:**
  - `src/config/runtime.ts`: Zod-validated `APP_MODE`, `DB_DRIVER`, and client branding/terminology helpers.
  - `src/db/index.ts`: Dual cloud Neon (`@neondatabase/serverless`) and local Postgres (`pg`) Drizzle driver switch.
  - `src/db/reset-demo.ts`: Guarded demo reset and seeding.
- **Single-Repo Mode Isolation (`APP_MODE`):** Every feature must support `public-demo`, `client-demo`, `production`, and `self-hosted` from this single codebase:
  - **Config-driven branding:** Never hardcode client names, logos, or industry terms into shared components; read them from `src/config/runtime.ts`.
  - **Demo Reset Protection:** Any demo reset UI, Server Action, or `/api/demo/reset` route MUST verify `isDemoMode` on the server and return `403` in `production` or `self-hosted`.
  - **Seed & Reset Parity:** Whenever you add or alter a Drizzle table/column, update `src/db/reset-demo.ts` in the same task so the reset button never breaks.

## YardPass Domain & Compliance Rules
- **Product Scope:** YardPass is a Yorkstead equipment-rental yard return check-in product (meter and fuel delta calculation, photo walkaround, damage pins, zero-login customer signature, locked settlement certificate, ERP reconciliation, and QuickBooks/PoR CSV export).
- **Business & Privacy Guardrails:**
  - Do not invent pricing, commitments, or customer claims. Pricing lives in the Notion "Pricing" page, never in this repo.
  - Agents never send communication outside Yorkstead. Only Brandon or Erica send.
  - This repo may be public: no customer names, real PII, secrets, or pricing.
  - A real Yorkstead business phone must never appear in demo data, fixtures, docs, or UI. Demo phone numbers must strictly use the reserved `NNN-555-0100` to `NNN-555-0199` range and `@example.com` / `@example.org` emails (enforced by `bun run check:fictional`).
- **Engineering Standards:**
  - Specs live in `specs/<NNN>-<slug>/` (`spec.md`, `plan.md`, `tasks.md`), indexed in `specs/INDEX.md` and summarized in root `spec.md`.
  - Money is integer cents on any new schema code (Spec 002 migrates existing `numeric` columns).
  - Server decides tenant: never trust a client-supplied `yardId`.
  - Migrations require rollback notes.
  - Run `bun run verify` (`lint`, `typecheck`, `test`, `check:fictional`, `build`) before declaring work done.

## Fast Execution (Auto-Approved)
- Read any non-secret file in the repo.
- Create/edit files in `src/`, `drizzle/`, `scripts/`, `tests/`, and `STATUS.md`.
- Run `bun run lint`, `bun run typecheck` (`bunx tsc --noEmit`), `bun test`, `bun run build`, and `bunx drizzle-kit generate`.
- Stage and commit locally (`git add`, `git commit`).

## Mandatory Guardrails (Stop & Ask First)
- Modifying `spec.md`, `AGENTS.md`, `CLAUDE.md`, `next.config.*`, `drizzle.config.ts`, `Dockerfile`, `docker-compose.yml`, or `.env*`.
- Installing/upgrading packages (`bun add`, `bun remove`).
- **Database Execution:** NEVER run `drizzle-kit push`, `drizzle-kit migrate`, `drizzle-kit drop`, or reset/seed scripts without explicit confirmation and verifying `DATABASE_URL` points to local Postgres (not Neon).
- Running `git push`, `git reset --hard`, or external network/webhook calls.
- Merging PRs, deploying to production, making material deviations from approved specifications, or sending external communications — all require explicit owner (Brandon) approval.

## END / Relay Protocol (After Every Task)
1. Run `bun run typecheck && bun run lint` and verify zero errors.
2. Check off the completed task in `STATUS.md`, update **Next Step**, and add any gotchas under **Handoff Notes**.
3. Commit locally (`git add -A && git commit -m "..."`) so another agent can take over immediately if usage limits hit.
