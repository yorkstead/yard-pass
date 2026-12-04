# Plan: Slice A, repo baseline

**Spec:** `spec.md` · **Status:** Draft (2026-12-04). Covers slice A only; B to E get their own plans once D1–D4 are answered.

## Start condition
The review fixes must be committed and merged to `main` first. On 2026-12-04 they were in progress and uncommitted in the main working tree (`components/MobileWalkaround.tsx`, `lib/sample-data.ts`, `lib/types.ts`, `lib/utils.ts` at last check). Then branch `feat/001a-repo-baseline` from the updated `main`.

## Trial results
Run on 2026-12-04 in a scratch copy of commit `d8cfc91`, **without** the in-progress fixes.

| Step | Result |
|---|---|
| Remove unused packages, upgrade to Next 16.5.0, reduce `next.config.ts` | Typecheck and build pass; lint has `<img>` warnings only |
| `npm audit --omit=dev` | 0 findings |
| Fresh `bun install` and build | Pass |
| `bun audit` | 19 findings (18 high, 1 moderate) in the dev tree; `--prod` clean |
| Then Tailwind and `@tailwindcss/postcss` 4.3.5 | `bun audit` 0 findings; build passes |

Not tried: tests, CI, the `verify` script, or a visual check after the upgrades.

## Approach
1. **Package manager:** bun, as in TicketWrap and Estate Closeout. Commit `bun.lock`.
2. **Dependencies:** remove `@google/genai`, `firebase-tools`, `@hookform/resolvers`, `class-variance-authority`, `@tailwindcss/typography`, `tw-animate-css`, `motion`.
3. **Keep:** `clsx`, `tailwind-merge` and `lib/utils.ts`. The fixes add date and time helpers to that file. An earlier trial deleted it because nothing imported it at `d8cfc91`.
4. **Upgrades:** `next` and `eslint-config-next` to 16.5.0; `tailwindcss` and `@tailwindcss/postcss` to 4.3.5.
5. **Config:** `next.config.ts` keeps `reactStrictMode` and `output: 'standalone'`. Drop the `eslint` key, `typescript` defaults, `images.remotePatterns`, `transpilePackages` and the `webpack` block. Accept the `tsconfig.json` changes Next 16 makes (`jsx: react-jsx`, extra `include`).
6. **Cleanup:** delete `hooks/use-mobile.ts`, `src/`, `.eslintrc.json`; remove the Gemini entries from `.env.example` and `metadata.json`.
7. **Tests:** `bun test` on the four calculation helpers and the date helpers added by the fixes. Tests record current behavior; money moves to cents in slice B.
8. **Verify:** `"verify": "tsc --noEmit && eslint . && bun test && next build"`, plus `.github/workflows/verify.yml` running a frozen-lockfile install, `bun run verify` and `bun audit`.
9. **Docs:** `README.md` (what it is, demo-only status, commands) and `AGENTS.md` (scope limits, invariants from the spec, owner gates).

## Risks
- The fixes may start using something listed for removal. Re-check imports on the merged code before removing anything.
- Tailwind and Next upgrades can change appearance. Check all four views, light and dark, and print preview of the certificate.
- Date helpers depend on the current time; tests must fix the clock.

## Rollback
Revert the PR. No data or infrastructure is involved.
