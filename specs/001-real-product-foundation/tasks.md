# Tasks: Slice A, repo baseline

**Plan:** `plan.md`. Do not start until T001 is true.

## Gate
- [x] T001 Review fixes are committed and merged to `main`; working tree is clean
- [x] T002 Brandon approves slice A
- [x] T003 Branch `feat/001a-repo-baseline` from `main`

## Dependencies and config
- [x] T004 Search the merged code for imports of every package and file listed for removal; keep anything now used
- [x] T005 Rename package to `yardpass`
- [x] T006 Remove unused packages (plan step 2)
- [x] T007 Upgrade Next, `eslint-config-next`, Tailwind, `@tailwindcss/postcss`
- [x] T008 Reduce `next.config.ts`; accept `tsconfig.json` changes
- [x] T009 Delete `hooks/use-mobile.ts`, `src/`, `.eslintrc.json`
- [x] T010 Remove Gemini entries from `.env.example` and `metadata.json`
- [x] T011 Generate and commit `bun.lock`

## Tests and automation
- [x] T012 Unit tests for `calculateFuelDeficit`, `calculateFuelCost`, `calculateHourOverage`, `calculateHourCost` (full tank, empty, over 100%, return below checkout meter, rounding)
- [x] T013 Unit tests for the date helpers in `lib/utils.ts` (legacy UTC strings, empty and invalid input, day boundary in `America/Denver`)
- [x] T014 Add `test` and `verify` scripts
- [x] T015 Add `.github/workflows/verify.yml`

## Docs
- [x] T016 Write `README.md`
- [x] T017 Write `AGENTS.md`

## Verification
- [x] T018 Clean checkout: `bun install --frozen-lockfile`, `bun run verify` (15 tests pass, 0 lint errors, 8 `<img>` warnings, build) and `bun audit` (clean), 2026-12-04
- [ ] T019 Browser check of all four views, light and dark, and certificate print preview
- [ ] T020 Open the PR; Brandon merges

## Notes, 2026-12-04
- Merged into local `main` without a PR at Brandon's request; T020 does not apply unless a PR is opened.
- T019 partial: dispatch board, walkaround step 1 and certificate checked in light mode, customer view in dark mode. Print preview and other combinations not checked.
- `main` pushed on 2026-12-04; the CI run passed (https://github.com/yorkstead/yardpass/actions/runs/47346677292).
