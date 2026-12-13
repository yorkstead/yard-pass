# Yard Onboarding Checklist

- [ ] Provision dedicated database and run `bun run db:migrate`.
- [ ] Configure private R2 bucket (no public bucket policy or `R2_PUBLIC_URL`).
- [ ] Import equipment catalog via `bun run scripts/import-equipment.ts -- --yard <yard-id> --csv docs/delivery/import-equipment.csv`.
- [ ] Create initial `owner` and `yard_tech` / `counter_manager` accounts.
- [ ] Verify `/login`, return check-in settlement math, customer `/sign/[token]` flow, and `/api/checkins/[id]/verify`.
