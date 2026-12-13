# YardPass Client Delivery Pack

## 1. Architecture
- **Runtime:** Next.js App Router + Drizzle ORM (`DB_DRIVER=neon` or `postgres`) + private Cloudflare R2 / local photo storage.
- **Modes (`APP_MODE`):** `public-demo`, `client-demo`, `production`, `self-hosted`.
- **Auth:** `scrypt` password + optional per-user hashed PIN (5-failure 15-min lockout), opaque `yp_session` DB sessions (`30d` absolute / `7d` idle).

## 2. Included Files
- `runbook.md` — environment variables, migrations, and backup/restore steps.
- `onboarding-checklist.md` — single-yard go-live checklist.
- `import-equipment.csv` — sample equipment import template (`scripts/import-equipment.ts`).
- `acceptance-test.md` — smoke & sign-off verification steps.
- `license-and-disclaimer.md` — license & domain disclaimer placeholder (pending legal review).
