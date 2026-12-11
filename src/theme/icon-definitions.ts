/**
 * Yorkstead Systems — Unified App Icon Architecture (1024x1024 squircle tiles)
 *
 * Spec rules:
 * - Master canvas: 1024x1024 squircle (rx=230) on Deep Slate Charcoal (#11161D)
 * - Safe-zone padding: 22% internal margin (artbox x/y in [225, 799])
 * - Uniform geometric strokes, flat matte fills, zero shadows or gradients
 * - No micro-text (only the geometric Y monogram on Yorkstead Systems)
 */

export type AppIconId =
  | "yorkstead-systems"
  | "estate-closeout"
  | "ticketwrap"
  | "yardpass"
  | "rework-flow";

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
      "Flat geometric clock-hand Y monogram in Warm Alabaster Paper with Signal Electric Blue minute hand and center hub.",
  },
  "estate-closeout": {
    id: "estate-closeout",
    name: "Estate Closeout",
    description:
      "Pitched roofline framing a structured settlement ledger with Signal Electric Blue page fold and Approval Emerald Green checkmark badge.",
  },
  ticketwrap: {
    id: "ticketwrap",
    name: "TicketWrap",
    description:
      "Perforated field work-order ticket with Signal Electric Blue signature strip and Approval Emerald Green sign-off checkmark.",
  },
  yardpass: {
    id: "yardpass",
    name: "YardPass",
    description:
      "Striped industrial security barrier gate over an access pass card with Signal Electric Blue directional pass stripe and Sticky-Note Amber pivot indicator.",
  },
  "rework-flow": {
    id: "rework-flow",
    name: "ReworkFlow",
    description:
      "Stacked freight boxes on a shipping pallet with Signal Electric Blue closed-loop routing arrows and Sticky-Note Amber inspection tag.",
  },
};

export const APP_ICON_IDS: readonly AppIconId[] = [
  "yorkstead-systems",
  "estate-closeout",
  "ticketwrap",
  "yardpass",
  "rework-flow",
];

const ICON_INNER_MARKUP: Record<AppIconId, string> = {
  "yorkstead-systems": `
  <rect x="0" y="0" width="1024" height="1024" rx="230" fill="#11161D" />
  <line x1="512" y1="528" x2="248" y2="264" stroke="#F7F6F0" stroke-width="88" stroke-linecap="round" />
  <line x1="512" y1="528" x2="512" y2="792" stroke="#F7F6F0" stroke-width="88" stroke-linecap="round" />
  <line x1="512" y1="528" x2="776" y2="264" stroke="#0A84FF" stroke-width="88" stroke-linecap="round" />
  <circle cx="512" cy="528" r="70" fill="#0A84FF" />
  <circle cx="512" cy="528" r="14" fill="#F7F6F0" />
`.trim(),

  "estate-closeout": `
  <rect x="0" y="0" width="1024" height="1024" rx="230" fill="#11161D" />
  <polyline points="172,380 512,172 852,380" fill="none" stroke="#F7F6F0" stroke-width="54" stroke-linecap="square" stroke-linejoin="miter" />
  <polygon points="272,396 604,396 716,508 716,836 272,836" fill="none" stroke="#F7F6F0" stroke-width="48" stroke-linejoin="miter" />
  <polygon points="604,396 604,508 716,508" fill="#0A84FF" />
  <line x1="350" y1="536" x2="554" y2="536" stroke="#F7F6F0" stroke-width="42" stroke-linecap="square" />
  <line x1="350" y1="628" x2="616" y2="628" stroke="#F7F6F0" stroke-width="42" stroke-linecap="square" />
  <line x1="350" y1="720" x2="512" y2="720" stroke="#F7F6F0" stroke-width="42" stroke-linecap="square" />
  <circle cx="724" cy="738" r="130" fill="#11161D" />
  <circle cx="724" cy="738" r="104" fill="#16A34A" />
  <polyline points="676,740 712,776 776,700" fill="none" stroke="#F7F6F0" stroke-width="42" stroke-linecap="square" stroke-linejoin="miter" />
`.trim(),

  ticketwrap: `
  <rect x="0" y="0" width="1024" height="1024" rx="230" fill="#11161D" />
  <path d="M 204 196 H 756 V 476 A 50 50 0 0 0 756 576 V 816 H 204 V 576 A 50 50 0 0 0 204 476 Z" fill="none" stroke="#F7F6F0" stroke-width="50" stroke-linejoin="miter" />
  <line x1="308" y1="318" x2="650" y2="318" stroke="#F7F6F0" stroke-width="44" stroke-linecap="square" />
  <line x1="308" y1="412" x2="556" y2="412" stroke="#F7F6F0" stroke-width="44" stroke-linecap="square" />
  <line x1="286" y1="526" x2="674" y2="526" stroke="#F7F6F0" stroke-width="24" stroke-dasharray="34 38" stroke-linecap="butt" />
  <rect x="308" y="636" width="264" height="54" fill="#0A84FF" />
  <circle cx="724" cy="738" r="130" fill="#11161D" />
  <circle cx="724" cy="738" r="104" fill="#16A34A" />
  <polyline points="676,740 712,776 776,700" fill="none" stroke="#F7F6F0" stroke-width="42" stroke-linecap="square" stroke-linejoin="miter" />
`.trim(),

  yardpass: `
  <rect x="0" y="0" width="1024" height="1024" rx="230" fill="#11161D" />
  <rect x="196" y="388" width="60" height="444" fill="#F7F6F0" />
  <rect x="320" y="476" width="508" height="344" fill="none" stroke="#F7F6F0" stroke-width="48" stroke-linejoin="miter" />
  <rect x="392" y="562" width="364" height="60" fill="#0A84FF" />
  <line x1="392" y1="700" x2="584" y2="700" stroke="#F7F6F0" stroke-width="44" stroke-linecap="square" />
  <polygon points="306,326 394,304 364,374 276,396" fill="#F7F6F0" />
  <polygon points="448,292 536,270 506,340 418,362" fill="#F7F6F0" />
  <polygon points="590,256 678,234 648,304 560,326" fill="#F7F6F0" />
  <polygon points="732,222 820,200 790,270 702,292" fill="#F7F6F0" />
  <circle cx="226" cy="364" r="80" fill="#11161D" />
  <circle cx="226" cy="364" r="58" fill="#FDE68A" />
  <circle cx="226" cy="364" r="20" fill="#11161D" />
`.trim(),

  "rework-flow": `
  <rect x="0" y="0" width="1024" height="1024" rx="230" fill="#11161D" />
  <rect x="208" y="736" width="608" height="40" fill="#F7F6F0" />
  <rect x="224" y="776" width="80" height="50" fill="#F7F6F0" />
  <rect x="472" y="776" width="80" height="50" fill="#F7F6F0" />
  <rect x="720" y="776" width="80" height="50" fill="#F7F6F0" />
  <rect x="284" y="532" width="456" height="190" fill="none" stroke="#F7F6F0" stroke-width="46" stroke-linejoin="miter" />
  <rect x="360" y="340" width="304" height="180" fill="none" stroke="#F7F6F0" stroke-width="46" stroke-linejoin="miter" />
  <rect x="524" y="390" width="88" height="60" fill="#FDE68A" />
  <polyline points="206,480 206,210 756,210" fill="none" stroke="#0A84FF" stroke-width="46" stroke-linecap="square" stroke-linejoin="miter" />
  <polygon points="822,210 730,156 730,264" fill="#0A84FF" />
  <polyline points="812,330 812,566" fill="none" stroke="#0A84FF" stroke-width="46" stroke-linecap="square" stroke-linejoin="miter" />
  <polygon points="812,634 758,542 866,542" fill="#0A84FF" />
`.trim(),
};

export function getAppIconInnerMarkup(id: AppIconId): string {
  return ICON_INNER_MARKUP[id];
}

export function renderAppIconSvg(id: AppIconId): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024" fill="none">\n  ${ICON_INNER_MARKUP[id]}\n</svg>\n`;
}
