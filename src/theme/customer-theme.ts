import {
  MIN_TEXT_CONTRAST_RATIO,
  contrastRatio,
  mixHex,
  normalizeHexColor,
  nudgeForContrast,
  pickReadableForeground,
} from "./contrast";
import type { AppIconId } from "./icon-definitions";
import {
  THEME_CSS_VAR_MAP,
  YORKSTEAD_DARK_TOKENS,
  YORKSTEAD_LIGHT_TOKENS,
  type ThemeSurfaceTokens,
} from "./tokens";

export type CustomerThemeMode = "layered" | "full";

export interface CustomerThemeInput {
  key?: string;
  businessName: string;
  appName: string;
  badgeLabel?: string;
  attribution?: string;
  logoUrl?: string;
  appIconId?: AppIconId;
  mode?: CustomerThemeMode;
  brand?: {
    primary?: string;
    accent?: string;
    darkPrimary?: string;
    darkAccent?: string;
  };
  surfaceOverrides?: {
    light?: Partial<ThemeSurfaceTokens>;
    dark?: Partial<ThemeSurfaceTokens>;
    fontSans?: string;
    fontMono?: string;
  };
}

export interface ThemeResolutionNote {
  level: "derived" | "nudged" | "ignored";
  message: string;
}

export interface ResolvedCustomerTheme {
  key: string;
  businessName: string;
  appName: string;
  badgeLabel: string;
  attribution: string;
  logoUrl?: string;
  appIconId: AppIconId;
  mode: CustomerThemeMode;
  light: ThemeSurfaceTokens;
  dark: ThemeSurfaceTokens;
  fontSans?: string;
  fontMono?: string;
  notes: ThemeResolutionNote[];
}

export class ThemeContrastError extends Error {
  constructor(readonly failures: string[]) {
    super(`Customer theme failed validation:\n- ${failures.join("\n- ")}`);
    this.name = "ThemeContrastError";
  }
}

const SAFE_FONT_PATTERN = /^[\w ,"'().-]+$/;
const SAFE_KEY_PATTERN = /^[a-z0-9-]{2,64}$/;
const VALID_ICON_IDS: readonly AppIconId[] = [
  "yorkstead-systems",
  "estate-closeout",
  "ticketwrap",
  "yardpass",
  "rework-flow",
];

function sanitizeLogoUrl(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:") {
      return parsed.toString();
    }
  } catch {
    return undefined;
  }
  return undefined;
}

function sanitizeFontStack(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 160 || !SAFE_FONT_PATTERN.test(trimmed)) {
    return undefined;
  }
  return trimmed;
}

function applyFullSurfaceOverrides(
  base: ThemeSurfaceTokens,
  overrides: Partial<ThemeSurfaceTokens> | undefined,
  failures: string[],
): ThemeSurfaceTokens {
  if (!overrides) return { ...base };
  const next: ThemeSurfaceTokens = { ...base };
  for (const [tokenKey, rawVal] of Object.entries(overrides)) {
    if (!(tokenKey in THEME_CSS_VAR_MAP) || typeof rawVal !== "string") continue;
    const hex = normalizeHexColor(rawVal);
    if (!hex) {
      failures.push(`Surface token "${tokenKey}" has invalid hex "${rawVal}".`);
      continue;
    }
    next[tokenKey as keyof ThemeSurfaceTokens] = hex;
  }
  return next;
}

export function resolveCustomerTheme(
  input?: Partial<CustomerThemeInput>,
  options: { strict?: boolean } = {},
): ResolvedCustomerTheme {
  const strict = Boolean(options.strict);
  const notes: ThemeResolutionNote[] = [];
  const failures: string[] = [];

  const mode: CustomerThemeMode = input?.mode === "full" ? "full" : "layered";
  const key =
    input?.key && SAFE_KEY_PATTERN.test(input.key.trim())
      ? input.key.trim()
      : "yorkstead";
  const businessName = input?.businessName?.trim() || "Yorkstead Systems";
  const appName = input?.appName?.trim() || "Yorkstead App";
  const badgeLabel = input?.badgeLabel?.trim() || "OPERATIONS";
  const attribution =
    input?.attribution?.trim() || "Built by Yorkstead Systems";
  const logoUrl = sanitizeLogoUrl(input?.logoUrl);
  const appIconId: AppIconId =
    input?.appIconId && VALID_ICON_IDS.includes(input.appIconId)
      ? input.appIconId
      : "yorkstead-systems";

  let light: ThemeSurfaceTokens = { ...YORKSTEAD_LIGHT_TOKENS };
  let dark: ThemeSurfaceTokens = { ...YORKSTEAD_DARK_TOKENS };

  if (mode === "full" && input?.surfaceOverrides) {
    light = applyFullSurfaceOverrides(
      light,
      input.surfaceOverrides.light,
      failures,
    );
    dark = applyFullSurfaceOverrides(
      dark,
      input.surfaceOverrides.dark,
      failures,
    );
  } else if (mode === "layered" && input?.surfaceOverrides) {
    notes.push({
      level: "ignored",
      message: "Surface and font overrides ignored in layered mode.",
    });
  }

  // Apply light brand primary
  if (input?.brand?.primary) {
    const primary = normalizeHexColor(input.brand.primary);
    if (!primary) {
      failures.push(`Invalid brand.primary hex "${input.brand.primary}".`);
    } else {
      light.primary = primary;
      light.ring = primary;
      light.primaryForeground = pickReadableForeground(primary);
      light.primarySoft = mixHex(primary, light.background, 0.88);
      const textCheck = nudgeForContrast(
        primary,
        "#11161D",
        [light.background, light.card],
        MIN_TEXT_CONTRAST_RATIO,
      );
      if (textCheck.nudged && strict) {
        failures.push(
          `brand.primary (${primary}) has contrast < ${MIN_TEXT_CONTRAST_RATIO}:1 for small text on light surfaces.`,
        );
      }
      light.primaryText = textCheck.color;
      if (textCheck.nudged) {
        notes.push({
          level: "nudged",
          message: `Light primaryText nudged from ${primary} to ${textCheck.color} for >=4.5:1 contrast.`,
        });
      }
      if (!input.brand.darkPrimary) {
        const darkPrimaryCheck = nudgeForContrast(
          primary,
          "#FFFFFF",
          [dark.background, dark.card],
          MIN_TEXT_CONTRAST_RATIO,
        );
        dark.primary = primary;
        dark.ring = primary;
        dark.primaryForeground = pickReadableForeground(primary);
        dark.primarySoft = mixHex(primary, dark.background, 0.82);
        dark.primaryText = darkPrimaryCheck.color;
      }
    }
  }

  // Apply dark brand primary if explicitly supplied
  if (input?.brand?.darkPrimary) {
    const darkPrimary = normalizeHexColor(input.brand.darkPrimary);
    if (!darkPrimary) {
      failures.push(
        `Invalid brand.darkPrimary hex "${input.brand.darkPrimary}".`,
      );
    } else {
      dark.primary = darkPrimary;
      dark.ring = darkPrimary;
      dark.primaryForeground = pickReadableForeground(darkPrimary);
      dark.primarySoft = mixHex(darkPrimary, dark.background, 0.82);
      const check = nudgeForContrast(
        darkPrimary,
        "#FFFFFF",
        [dark.background, dark.card],
        MIN_TEXT_CONTRAST_RATIO,
      );
      if (check.nudged && strict) {
        failures.push(
          `brand.darkPrimary (${darkPrimary}) has contrast < ${MIN_TEXT_CONTRAST_RATIO}:1 for small text on dark surfaces.`,
        );
      }
      dark.primaryText = check.color;
    }
  }

  // Apply light/dark accent
  if (input?.brand?.accent) {
    const accent = normalizeHexColor(input.brand.accent);
    if (!accent) {
      failures.push(`Invalid brand.accent hex "${input.brand.accent}".`);
    } else {
      light.accent = mixHex(accent, light.background, 0.86);
      light.accentForeground = pickReadableForeground(light.accent);
    }
  }
  if (input?.brand?.darkAccent) {
    const darkAccent = normalizeHexColor(input.brand.darkAccent);
    if (!darkAccent) {
      failures.push(
        `Invalid brand.darkAccent hex "${input.brand.darkAccent}".`,
      );
    } else {
      dark.accent = mixHex(darkAccent, dark.background, 0.8);
      dark.accentForeground = pickReadableForeground(dark.accent);
    }
  }

  // Strict surface contrast check for full mode
  if (strict) {
    const lightTextRatio = contrastRatio(light.foreground, light.background);
    if (lightTextRatio < MIN_TEXT_CONTRAST_RATIO) {
      failures.push(
        `Light foreground/background contrast (${lightTextRatio}:1) is below ${MIN_TEXT_CONTRAST_RATIO}:1.`,
      );
    }
    const darkTextRatio = contrastRatio(dark.foreground, dark.background);
    if (darkTextRatio < MIN_TEXT_CONTRAST_RATIO) {
      failures.push(
        `Dark foreground/background contrast (${darkTextRatio}:1) is below ${MIN_TEXT_CONTRAST_RATIO}:1.`,
      );
    }
  }

  if (failures.length > 0 && strict) {
    throw new ThemeContrastError(failures);
  }

  const fontSans =
    mode === "full"
      ? sanitizeFontStack(input?.surfaceOverrides?.fontSans)
      : undefined;
  const fontMono =
    mode === "full"
      ? sanitizeFontStack(input?.surfaceOverrides?.fontMono)
      : undefined;

  return {
    key,
    businessName,
    appName,
    badgeLabel,
    attribution,
    logoUrl,
    appIconId,
    mode,
    light,
    dark,
    fontSans,
    fontMono,
    notes,
  };
}

export function renderCustomerThemeCss(theme: ResolvedCustomerTheme): string {
  const lightEntries: string[] = [];
  const darkEntries: string[] = [];

  for (const [tokenKey, cssVar] of Object.entries(THEME_CSS_VAR_MAP)) {
    const key = tokenKey as keyof ThemeSurfaceTokens;
    if (theme.light[key] !== YORKSTEAD_LIGHT_TOKENS[key]) {
      lightEntries.push(`  ${cssVar}: ${theme.light[key]};`);
    }
    if (theme.dark[key] !== YORKSTEAD_DARK_TOKENS[key]) {
      darkEntries.push(`  ${cssVar}: ${theme.dark[key]};`);
    }
  }

  if (theme.fontSans) {
    lightEntries.push(`  --font-sans: ${theme.fontSans};`);
  }
  if (theme.fontMono) {
    lightEntries.push(`  --font-mono: ${theme.fontMono};`);
  }

  const blocks: string[] = [];
  if (lightEntries.length > 0) {
    blocks.push(`:root {\n${lightEntries.join("\n")}\n}`);
  }
  if (darkEntries.length > 0) {
    blocks.push(`.dark {\n${darkEntries.join("\n")}\n}`);
  }
  return blocks.join("\n");
}

export function loadCustomerThemeFromEnv(
  env: Record<string, string | undefined> = process.env,
): ResolvedCustomerTheme {
  let jsonInput: Partial<CustomerThemeInput> = {};
  const rawJson = env.NEXT_PUBLIC_BRAND_THEME_JSON?.trim();
  if (rawJson) {
    try {
      const parsed = JSON.parse(rawJson) as unknown;
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        jsonInput = parsed as Partial<CustomerThemeInput>;
      }
    } catch {
      // Ignore malformed JSON env and fall back safely
    }
  }

  return resolveCustomerTheme({
    ...jsonInput,
    appName: env.NEXT_PUBLIC_APP_NAME?.trim() || jsonInput.appName,
    businessName: env.NEXT_PUBLIC_CLIENT_NAME?.trim() || jsonInput.businessName,
    badgeLabel: env.NEXT_PUBLIC_TRADE_TYPE?.trim() || jsonInput.badgeLabel,
    logoUrl: env.NEXT_PUBLIC_BRAND_LOGO_URL?.trim() || jsonInput.logoUrl,
    mode:
      env.NEXT_PUBLIC_BRAND_MODE === "full"
        ? "full"
        : jsonInput.mode ?? "layered",
    brand: {
      ...jsonInput.brand,
      primary: env.NEXT_PUBLIC_BRAND_PRIMARY?.trim() || jsonInput.brand?.primary,
      accent: env.NEXT_PUBLIC_BRAND_ACCENT?.trim() || jsonInput.brand?.accent,
    },
  });
}
