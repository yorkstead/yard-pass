# AGENTS.md: YardPass

## Scope
- Read `specs/001-real-product-foundation/spec.md` before changing behavior. Work one slice at a time.
- No payments, SMS or email sending, rental-system integrations, offline capture or GPS verification unless an approved spec adds them.
- Never claim in the interface that something is verified, secured or recorded unless the code does it.

## Invariants for new server-side work
- The server calculates fees. Money moves to integer cents in slice B.
- Every read and write is checked for role and tenant on the server.
- Signed or disputed check-ins are immutable.
- No real names, phones, emails or photos in git, fixtures, logs or screenshots.

## Checks and gates
- Run `bun run verify` before opening or updating a PR, and report real output.
- Use bun and commit `bun.lock`. Do not add a second lockfile.
- Brandon merges, deploys, provisions secrets and runs production migrations.
