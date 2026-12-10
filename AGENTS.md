# Yorkstead Systems — Single-Repo Agent Rules

## START Protocol (Every Session)
1. Read `spec.md` and `STATUS.md`.
2. Run `git status` and verify the active branch before editing any files.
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

## END / Relay Protocol (After Every Task)
1. Run `bun run typecheck && bun run lint` and verify zero errors.
2. Check off the completed task in `STATUS.md`, update **Next Step**, and add any gotchas under **Handoff Notes**.
3. Commit locally (`git add -A && git commit -m "..."`) so another agent can take over immediately if usage limits hit.

