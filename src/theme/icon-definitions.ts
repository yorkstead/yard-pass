/**
 * Yorkstead Systems — Unified App Icon Architecture (Drive Icon Kit)
 *
 * - Background-free transparent 256x256 SVGs sourced from My Drive/icons
 * - Dual-mode contrast:
 *   - Light surfaces (`black-blue`): #111520 primary + #1A85FF Signal Electric Blue
 *   - Dark surfaces (`white-blue`): #FFFFFF primary + #1A85FF Signal Electric Blue (+ #DCE2EB tape on box-check)
 * - Adaptive SVGs use `currentColor` + `@media(prefers-color-scheme:dark)`
 */

export type AppIconId =
  | "yorkstead-systems"
  | "estate-closeout"
  | "ticketwrap"
  | "yardpass"
  | "rework-flow";

export type AppIconVariant = "auto" | "light" | "dark";

export interface AppIconMeta {
  id: AppIconId;
  name: string;
  description: string;
}

export const APP_ICON_META: Record<AppIconId, AppIconMeta> = {
  "yorkstead-systems": {
    id: "yorkstead-systems",
    name: "Yorkstead Systems",
    description:
      "Flat geometric clock-hand Y-mark with Signal Electric Blue minute hand and open-center hub.",
  },
  "estate-closeout": {
    id: "estate-closeout",
    name: "Estate Closeout",
    description:
      "Architectural pitched shelter with Signal Electric Blue horizontal datum.",
  },
  ticketwrap: {
    id: "ticketwrap",
    name: "TicketWrap",
    description:
      "Industrial blower unit with Signal Electric Blue impeller blades.",
  },
  yardpass: {
    id: "yardpass",
    name: "YardPass",
    description:
      "Compact track loader with Signal Electric Blue bucket.",
  },
  "rework-flow": {
    id: "rework-flow",
    name: "ReworkFlow",
    description:
      "Isometric taped parcel box with Signal Electric Blue verification checkmark.",
  },
};

export const APP_ICON_IDS: readonly AppIconId[] = [
  "yorkstead-systems",
  "estate-closeout",
  "ticketwrap",
  "yardpass",
  "rework-flow",
];

function getPaletteForVariant(variant: AppIconVariant) {
  if (variant === "light") {
    return { primary: "#111520", tape: "#111520" };
  }
  if (variant === "dark") {
    return { primary: "#FFFFFF", tape: "#DCE2EB" };
  }
  return { primary: "currentColor", tape: "var(--yorkstead-tape, #111520)" };
}

export function getAppIconInnerMarkup(
  id: AppIconId,
  options?: { variant?: AppIconVariant; maskPrefix?: string },
): string {
  const variant = options?.variant ?? "auto";
  const prefix = options?.maskPrefix ?? id;
  const { primary, tape } = getPaletteForVariant(variant);

  switch (id) {
    case "yorkstead-systems": {
      const maskId = `${prefix}-h`;
      return `<defs><mask id="${maskId}" maskUnits="userSpaceOnUse" x="0" y="0" width="256" height="256"><rect width="256" height="256" fill="#fff"/><circle cx="128" cy="126" r="4.5" fill="#000"/></mask></defs>
<g mask="url(#${maskId})" stroke-linecap="round" fill="none" stroke-width="28">
<path d="M128 126 V222 M42 40 L128 126" stroke="${primary}"/>
<path d="M128 126 L214 40" stroke="#1A85FF"/>
<circle cx="128" cy="126" r="22" fill="#1A85FF" stroke="none"/></g>`;
    }

    case "estate-closeout":
      return `<g stroke-linecap="round" fill="none">
<path d="M22 126 H80" stroke="#1A85FF" stroke-width="8"/>
<path d="M80 126 H200" stroke="#1A85FF" stroke-width="16" stroke-linecap="butt"/>
<g stroke="${primary}"><path d="M42 126 V216 M30 218 H240 M88 206 H194" stroke-width="8"/>
<path d="M136 68.5 V216" stroke-width="8"/>
<path d="M82 82.0 V222 M200 52.5 V222" stroke-width="18" stroke-linecap="butt"/>
<path d="M56 92 L232 46" stroke-width="18" stroke-linecap="round"/></g></g>`;

    case "ticketwrap":
      return `<g fill="none" stroke="${primary}" stroke-width="12" stroke-linecap="round" stroke-linejoin="round">
<path d="M200 74 H170 V86.3 A76 76 0 1 1 104 48 H200"/>
<rect x="200" y="34" width="18" height="54" rx="3"/>
<path d="M66 186 L56 214 M142 186 L152 214"/>
<rect x="34" y="214" width="140" height="16" rx="3"/>
<circle cx="104" cy="124" r="46"/>
</g><path d="M117.0 124.0 Q137.9 126.4 123.2 160.2" stroke="#1A85FF" stroke-width="6.5" fill="none" stroke-linecap="round"/><path d="M110.5 135.3 Q118.9 154.6 82.3 158.8" stroke="#1A85FF" stroke-width="6.5" fill="none" stroke-linecap="round"/><path d="M97.5 135.3 Q85.0 152.2 63.0 122.6" stroke="#1A85FF" stroke-width="6.5" fill="none" stroke-linecap="round"/><path d="M91.0 124.0 Q70.1 121.6 84.8 87.8" stroke="#1A85FF" stroke-width="6.5" fill="none" stroke-linecap="round"/><path d="M97.5 112.7 Q89.1 93.4 125.7 89.2" stroke="#1A85FF" stroke-width="6.5" fill="none" stroke-linecap="round"/><path d="M110.5 112.7 Q123.0 95.8 145.0 125.4" stroke="#1A85FF" stroke-width="6.5" fill="none" stroke-linecap="round"/><circle cx="104" cy="124" r="10" fill="${primary}"/>`;

    case "yardpass":
      return `<g fill="none" stroke="${primary}" stroke-width="12" stroke-linecap="round" stroke-linejoin="round">
<rect x="24" y="170" width="150" height="46" rx="23"/>
<rect x="15" y="161" width="168" height="64" rx="32" stroke-width="5" stroke-dasharray="7 7" stroke-linecap="butt"/>
<path d="M40 170 V130 H148 L158 170"/>
<path d="M62 130 V42 H138 V54 H128 L146 130"/>
<path d="M80 108 V60 H114 L126 108 Z" stroke-width="9"/>
<path d="M90 130 L102 116 H118 L126 130" stroke-width="9"/>
<circle cx="60" cy="150" r="7" stroke-width="7"/>
<path d="M158 152 H184"/>
</g>
<g fill="${primary}"><circle cx="54" cy="193" r="13"/><circle cx="99" cy="193" r="13"/><circle cx="144" cy="193" r="13"/></g>
<path d="M184 146 Q184 138 192 138 H198 L238 208 Q241 216 233 216 H202 C182 216 172 200 178 178 Z" fill="#1A85FF" stroke="#1A85FF" stroke-width="6" stroke-linejoin="round"/>`;

    case "rework-flow": {
      const maskId = `${prefix}-m`;
      return `<defs><mask id="${maskId}" maskUnits="userSpaceOnUse" x="0" y="0" width="256" height="256"><rect width="256" height="256" fill="#fff"/><path d="M148 156 L172 180 L216 128" stroke="#000" stroke-width="44" fill="none" stroke-linecap="round" stroke-linejoin="round"/></mask></defs>
<g mask="url(#${maskId})"><path d="M133.7 48.5 L160.3 61.5 L82.3 99.5 V129.5 L55.7 108.5 L55.7 86.5 Z" fill="${tape}" stroke="${tape}" stroke-width="4" stroke-linejoin="round"/>
<g fill="none" stroke="${primary}" stroke-width="12" stroke-linecap="round" stroke-linejoin="round">
<path d="M108 36 L186 74 L186 178 L108 216 L30 178 L30 74 Z"/><path d="M30 74 L108 112 L186 74 M108 112 V216"/></g></g>
<path d="M148 156 L172 180 L216 128" stroke="#1A85FF" stroke-width="24" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
    }
  }
}

export function renderAppIconSvg(
  id: AppIconId,
  options?: { variant?: AppIconVariant; size?: number; maskable?: boolean },
): string {
  const variant = options?.variant ?? "auto";
  const size = options?.size ?? 256;

  if (options?.maskable) {
    const inner = getAppIconInnerMarkup(id, { variant: "light", maskPrefix: `${id}-mask` });
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-44 -44 344 344" width="${size}" height="${size}">
<rect x="-44" y="-44" width="344" height="344" fill="#F7F6F0"/>
${inner}
</svg>`;
  }

  const styleBlock =
    variant === "auto"
      ? `<style>:root{color:#111520;--yorkstead-tape:#111520}@media(prefers-color-scheme:dark){:root{color:#FFFFFF;--yorkstead-tape:#DCE2EB}}</style>\n`
      : "";

  const inner = getAppIconInnerMarkup(id, { variant });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="${size}" height="${size}">
${styleBlock}${inner}
</svg>`;
}
