# YardPass — Single-Repo Architecture Specification

## Overview
YardPass is Yorkstead Systems' equipment-rental yard return check-in and settlement application. It handles:
- Gate arrival queue and drop-off intake (`rental_contracts`)
- Mobile walkaround inspection (return meter hours, fuel level, timestamped photos, interactive damage pins)
- Server-side authoritative fuel deficit, hour overage, and damage total calculations
- Zero-login customer approval link (`accessToken`) and on-glass signature capture
- Tamper-evident SHA-256 audit seal (`isLocked`, `auditHash`), settlement certificate PDF/print view, ERP reconciliation, and QuickBooks / Point of Rental CSV export

Detailed feature specifications live in `specs/`:
- Index: [specs/INDEX.md](specs/INDEX.md)
- Spec 001 (Demo Hardening): [specs/001-demo-hardening/spec.md](specs/001-demo-hardening/spec.md)
- Spec 002 (Client Deliverable): [specs/002-client-deliverable/spec.md](specs/002-client-deliverable/spec.md)

## Single-Repo 4-Mode Architecture
All four deployment modes run from this single codebase, controlled by Zod-validated environment configuration in `src/config/runtime.ts`:

| `APP_MODE` | `isDemoMode` | Default `DEMO_ISOLATION` | Demo Endpoints (`/api/demo/*`) | Tenant Resolution |
|---|---|---|---|---|
| `public-demo` | `true` | `per-visitor` | Active (signed `yp_demo` cookie, 24h TTL) | Signed cookie (or local fallback if DB unset) |
| `client-demo` | `true` | `shared` | Active (shared resettable prospect yard) | Shared demo yard (overridable via `DEMO_ISOLATION`) |
| `production` | `false` | `null` | **403 Forbidden** | `CLIENT_YARD_ID` (server-configured) |
| `self-hosted` | `false` | `null` | **403 Forbidden** | `CLIENT_YARD_ID` (server-configured) |

## Dual Database Driver (`src/db/index.ts`)
- `DB_DRIVER="postgres"`: uses `pg` + `drizzle-orm/node-postgres` for local Docker / self-hosted Postgres.
- `DB_DRIVER="neon"`: uses `@neondatabase/serverless` `Pool` + `drizzle-orm/neon-serverless` for Neon serverless Postgres with full transaction support.

## Guarded Demo Reset (`src/db/reset-demo.ts`)
- Every demo mutation/reset helper asserts `isDemoMode` and throws `DemoModeDisabledError` in `production` or `self-hosted`.
- `/api/demo/session` and `/api/demo/reset` return HTTP `403` outside demo modes.
- Supports both per-visitor yard cloning (with 24h TTL, 500-yard cap, 10s cooldown) and shared demo yard reset (with 10s cooldown).

## Unified Photo Storage (`src/lib/photo-storage.ts`)
- `PHOTO_STORAGE_PROVIDER` supports `r2` (Cloudflare R2 private bucket), `local` (disk under `PHOTO_STORAGE_DIR`), and `disabled`.
- No base64 data-URL fallback in server-backed modes (`503` when storage is unavailable).
- `POST /api/upload` enforces tenant scoping, MIME allow-list, and size caps (5 MB demo, 10 MB prod/self-hosted).
- `GET /api/media` enforces private `Cache-Control` and tenant session / demo cookie / check-in `accessToken` authorization.
