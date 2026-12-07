# AGENTS.md: YardPass

## Scope
- Read `specs/001-real-product-foundation/spec.md` before changing behavior. Work one slice at a time.
- Slices A to E are implemented. A change that alters a rule in that spec needs a new slice or an
  approved spec update first.
- No payments, SMS or email sending, rental-system integrations, offline capture or GPS verification unless an approved spec adds them.
- Never claim in the interface that something is verified, secured or recorded unless the code does it.

## Invariants for new server-side work
- The server calculates fees. Money is integer cents, never a float.
- Every read and write is checked for role and tenant on the server.
- Signed or disputed check-ins are immutable. A correction is a linked revision.
- No real names, phones, emails or photos in git, fixtures, logs or screenshots.
- Demo shortcuts and data reset stay off in pilot mode.

## Checks and gates
- Run `bun run verify` before opening or updating a PR, and report real output.
- Database tests need `DATABASE_URL`; without it they skip.
- Use bun and commit `bun.lock`. Do not add a second lockfile.
- Brandon merges, deploys, provisions secrets and runs production migrations.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
