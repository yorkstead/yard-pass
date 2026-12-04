# Tasks: Slice A, repo baseline

**Plan:** `plan.md`. Do not start until T001 is true.

## Gate
- [ ] T001 Review fixes are committed and merged to `main`; working tree is clean
- [ ] T002 Brandon approves slice A
- [ ] T003 Branch `feat/001a-repo-baseline` from `main`

## Dependencies and config
- [ ] T004 Search the merged code for imports of every package and file listed for removal; keep anything now used
- [ ] T005 Rename package to `yardpass`
- [ ] T006 Remove unused packages (plan step 2)
- [ ] T007 Upgrade Next, `eslint-config-next`, Tailwind, `@tailwindcss/postcss`
- [ ] T008 Reduce `next.config.ts`; accept `tsconfig.json` changes
- [ ] T009 Delete `hooks/use-mobile.ts`, `src/`, `.eslintrc.json`
- [ ] T010 Remove Gemini entries from `.env.example` and `metadata.json`
- [ ] T011 Generate and commit `bun.lock`

## Tests and automation
- [ ] T012 Unit tests for `calculateFuelDeficit`, `calculateFuelCost`, `calculateHourOverage`, `calculateHourCost` (full tank, empty, over 100%, return below checkout meter, rounding)
- [ ] T013 Unit tests for the date helpers in `lib/utils.ts` (legacy UTC strings, empty and invalid input, day boundary in `America/Denver`)
- [ ] T014 Add `test` and `verify` scripts
- [ ] T015 Add `.github/workflows/verify.yml`

## Docs
- [ ] T016 Write `README.md`
- [ ] T017 Write `AGENTS.md`

## Verification
- [ ] T018 Clean checkout: `bun install --frozen-lockfile`, `bun run verify`, `bun audit`; paste real output into the PR
- [ ] T019 Browser check of all four views, light and dark, and certificate print preview
- [ ] T020 Open the PR; Brandon merges
