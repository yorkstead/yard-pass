# Yorkstead Systems — Self-Contained Theme & Icon Module

This directory (`src/theme/`) is the canonical, zero-dependency Yorkstead brand and customer-theming module. Every repo created from `yorkstead-starter` receives this module standalone so one-time-ownership customer handoffs have zero external package dependencies.

## House Palette (Authoritative)
- **Deep Slate Charcoal** `#11161D` — Icon tile background, structural ink, headers, dark canvas
- **Warm Alabaster Paper** `#F7F6F0` — Light UI canvas, icon linework, dark ink
- **Signal Electric Blue** `#0A84FF` — Primary actions, directional vectors, interactive beacons
- **Approval Emerald Green** `#16A34A` — Verified sign-offs, completed closeouts, live status
- **Sticky-Note Amber** `#FDE68A` — Field inspection tags, status indicators, attention flags

## Color Mode
Light-first (`#F7F6F0` canvas / `#11161D` ink) with an optional Dark toggle (`#11161D` canvas / `#F7F6F0` ink) persisted in `localStorage["yorkstead-theme"]`.

## Customer Theming (`mode: "layered"` vs `"full"`)
- **Layered (default):** Preserves Yorkstead surfaces, Geist typography, borders, and status tokens while swapping customer `primary`, `accent`, `businessName`, `appName`, `badgeLabel`, and `logoUrl` with automatic WCAG 2.1 contrast checking.
- **Full (opt-in):** Allows overriding `surfaceOverrides.light` / `surfaceOverrides.dark` and font stacks for full white-label builds.

### Configure via Environment Variables
```env
NEXT_PUBLIC_APP_NAME="TicketWrap"
NEXT_PUBLIC_CLIENT_NAME="Front Range Mechanical"
NEXT_PUBLIC_TRADE_TYPE="HVAC & Plumbing"
NEXT_PUBLIC_BRAND_PRIMARY="#0D7389"
NEXT_PUBLIC_BRAND_ACCENT="#11161D"
NEXT_PUBLIC_BRAND_MODE="layered"
```

### Configure via Database / Tenant Row
Pass the tenant's stored theme fields into `resolveCustomerTheme(input)` on the server and emit `renderCustomerThemeCss(resolved)` inside `<style id="yorkstead-customer-theme">`.

## App Icons
Run `bun scripts/generate-icons.ts` to regenerate `public/brand/icons/*.svg`, `*-1024.png`, `preview-sheet.png`, and `src/app/{icon.svg,icon.png,apple-icon.png,favicon.ico}`.
