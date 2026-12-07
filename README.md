# YardPass

Equipment rental return check-in: hour meter, fuel level, walkaround photos, damage notes, server-calculated fees and customer sign-off.

## Status

Slice A to E of `specs/001-real-product-foundation/` are implemented. The app now has a Postgres
database, staff sign-in, private photo storage, a customer sign-off link and a server-calculated
settlement.

Not finished: real customer data must not be entered until D4 (link expiry, retention and consent
wording) is confirmed with a real yard, and the demo seed contains synthetic records only.

## Commands

Requires [bun](https://bun.sh) and Postgres 16.

```bash
bun install
cp .env.example .env.local      # then set DATABASE_URL
bun run db:migrate              # applies lib/db/migrations in order
bun run db:seed                 # synthetic local/demo records (not for pilot)
bun run dev                     # local server on http://localhost:3000
bun run verify                  # typecheck, lint, tests, production build
bun audit                       # dependency advisories
```

`bun run verify` runs the unit tests. The database tests run only when `DATABASE_URL` is set, so CI
needs no secrets.

## Local setup

```bash
docker run -d --name yardpass-postgres \
  -e POSTGRES_PASSWORD=yardpass -e POSTGRES_USER=yardpass -e POSTGRES_DB=yardpass \
  -p 5433:5432 postgres:16-alpine
bun run db:migrate && bun run db:seed
```

Sign in with the seeded staff account (`yard.lead@example.com`, password from
`SEED_STAFF_PASSWORD`, default `yardpass-local-demo` for local use only).

## Layout

- `app/`: staff pages (`/`, `/walkaround/[id]`, `/certificates/[id]`), customer page (`/sign/[token]`),
  staff sign-in (`/login`) and the API routes
- `components/`: dispatch board, walkaround, customer portal, certificate, sign link panel
- `lib/db/`: database client, versioned migrations and tenant-scoped repositories
- `lib/domain/`: money in cents, fee calculation, snapshot hashes, shared types
- `lib/auth/`: password hashing, sessions and tenant guards
- `lib/storage/`: private photo storage (S3-compatible, with a local-disk driver for development)
- `tests/`: unit tests plus database tests that run when `DATABASE_URL` is set

## Rules the code keeps

- The server calculates every amount. The client sends readings, never totals.
- Money is integer cents. Fuel is billed from the contract's checkout level.
- A return meter below the checkout meter is rejected.
- Signed and disputed returns are immutable. Corrections become a linked revision.
- A sign link opens one return, allows one decision and expires after seven days.
- Photos are private. They are served through short-lived signed URLs.
- Timestamps are stored in UTC and shown in the yard's time zone.
