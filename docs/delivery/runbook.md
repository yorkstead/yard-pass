# YardPass Operator Runbook

## Environment Variables
- `APP_MODE=production` (or `self-hosted`)
- `DB_DRIVER=neon` (or `postgres`)
- `DATABASE_URL` (PostgreSQL connection string; `sslmode=verify-full` for hosted Neon)
- `AUTH_SECRET` (32+ random characters)
- `PHOTO_STORAGE_PROVIDER=r2` (or `local` with `PHOTO_STORAGE_DIR`)
- `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME` (private bucket)

## Migrations
```bash
bun run db:migrate:check
bun run db:migrate
```

## Yard Export
```bash
bun run export -- --yard <yard-id> --out ./exports/<yard-id>
```
