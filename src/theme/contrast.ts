/**
 * Zero-dependency WCAG 2.1 contrast & color math utilities.
 */

export const HEX_COLOR_PATTERN = /^#[0-9a-f]{6}$/i;
export const MIN_TEXT_CONTRAST_RATIO = 4.5;
export const MIN_UI_CONTRAST_RATIO = 3.0;

export function isHexColor(value: string): boolean {
  return HEX_COLOR_PATTERN.test(value.trim());
}

export function normalizeHexColor(value: string): string | null {
  const trimmed = value.trim();
  return HEX_COLOR_PATTERN.test(trimmed) ? trimmed.toUpperCase() : null;
}

function toRgb(hexColor: string): [number, number, number] {
  const hex = normalizeHexColor(hexColor);
  if (!hex) {
    throw new Error(`Invalid hex color: ${hexColor}`);
  }
  return [
    Number.parseInt(hex.slice(1, 3), 16),
    Number.parseInt(hex.slice(3, 5), 16),
    Number.parseInt(hex.slice(5, 7), 16),
  ];
}

function toHex(rgb: readonly [number, number, number]): string {
  return `#${rgb
    .map((channel) =>
      Math.round(Math.min(255, Math.max(0, channel)))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")
    .toUpperCase()}`;
}

function linearizeChannel(channel: number): number {
  const srgb = channel / 255;
  return srgb <= 0.04045 ? srgb / 12.92 : Math.pow((srgb + 0.055) / 1.055, 2.4);
}

export function relativeLuminance(hexColor: string): number {
  const [red, green, blue] = toRgb(hexColor);
  return (
    0.2126 * linearizeChannel(red) +
    0.7152 * linearizeChannel(green) +
    0.0722 * linearizeChannel(blue)
  );
}

export function contrastRatio(first: string, second: string): number {
  const lumA = relativeLuminance(first);
  const lumB = relativeLuminance(second);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}

export function mixHex(first: string, second: string, amount: number): string {
  const clamped = Math.min(1, Math.max(0, amount));
  const [r1, g1, b1] = toRgb(first);
  const [r2, g2, b2] = toRgb(second);
  return toHex([
    r1 + (r2 - r1) * clamped,
    g1 + (g2 - g1) * clamped,
    b1 + (b2 - b1) * clamped,
  ]);
}

export function pickReadableForeground(
  backgroundHex: string,
  darkInk = "#11161D",
  lightInk = "#FFFFFF",
): string {
  const onDark = contrastRatio(darkInk, backgroundHex);
  const onLight = contrastRatio(lightInk, backgroundHex);
  return onLight >= onDark ? lightInk : darkInk;
}

export function nudgeForContrast(
  fgHex: string,
  targetHex: string,
  backgrounds: readonly string[],
  minRatio = MIN_TEXT_CONTRAST_RATIO,
): { color: string; nudged: boolean } {
  const normalized = normalizeHexColor(fgHex);
  if (!normalized) {
    throw new Error(`Invalid hex color: ${fgHex}`);
  }
  if (backgrounds.every((bg) => contrastRatio(normalized, bg) >= minRatio)) {
    return { color: normalized, nudged: false };
  }
  for (let step = 1; step <= 50; step += 1) {
    const candidate = mixHex(normalized, targetHex, step * 0.02);
    if (backgrounds.every((bg) => contrastRatio(candidate, bg) >= minRatio)) {
      return { color: candidate, nudged: true };
    }
  }
  return { color: normalizeHexColor(targetHex) ?? targetHex, nudged: true };
}
