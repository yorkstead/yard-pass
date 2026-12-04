# YardPass

Equipment rental return check-in: hour meter, fuel level, walkaround photos, damage notes, fee calculation and customer sign-off.

## Status: demo only

The app runs entirely on sample data held in the browser. A refresh loses everything. There is no database, sign-in, photo storage or working customer link yet. Do not enter real customer data.

The plan for closing those gaps is in `specs/001-real-product-foundation/`.

## Commands

Requires [bun](https://bun.sh).

```bash
bun install
bun run dev      # local server on http://localhost:3000
bun run verify   # typecheck, lint, tests, production build
bun audit        # dependency advisories
```

## Layout

- `app/`: the single page and global styles
- `components/`: dispatch board, walkaround, customer view, certificate
- `lib/`: types, sample data, fee calculations, date helpers
- `tests/`: unit tests
