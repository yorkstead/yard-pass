/**
 * Yorkstead Systems — Authoritative Design Tokens
 * Derived from: Yorkstead Systems — Visual Brand & App Icon Specification
 */

export const YORKSTEAD_PALETTE = {
  deepSlateCharcoal: "#11161D",
  warmAlabasterPaper: "#F7F6F0",
  signalElectricBlue: "#0A84FF",
  approvalEmeraldGreen: "#16A34A",
  stickyNoteAmber: "#FDE68A",
} as const;

export interface ThemeSurfaceTokens {
  background: string;
  foreground: string;
  surface: string;
  surfaceRaised: string;
  card: string;
  cardForeground: string;
  popover: string;
  popoverForeground: string;
  primary: string;
  primaryForeground: string;
  primaryText: string;
  primarySoft: string;
  secondary: string;
  secondaryForeground: string;
  muted: string;
  mutedForeground: string;
  accent: string;
  accentForeground: string;
  border: string;
  input: string;
  ring: string;
  success: string;
  successSoft: string;
  successForeground: string;
  warning: string;
  warningBorder: string;
  warningForeground: string;
  destructive: string;
  destructiveSoft: string;
  destructiveForeground: string;
  info: string;
}

export const YORKSTEAD_LIGHT_TOKENS: ThemeSurfaceTokens = {
  background: "#F7F6F0",
  foreground: "#11161D",
  surface: "#F0EFE7",
  surfaceRaised: "#FFFFFF",
  card: "#FFFFFF",
  cardForeground: "#11161D",
  popover: "#FFFFFF",
  popoverForeground: "#11161D",
  primary: "#0A84FF",
  primaryForeground: "#FFFFFF",
  primaryText: "#0066CC",
  primarySoft: "#E5F2FF",
  secondary: "#ECEBE2",
  secondaryForeground: "#11161D",
  muted: "#ECEBE2",
  mutedForeground: "#4B5563",
  accent: "#E6E4DA",
  accentForeground: "#11161D",
  border: "#D6D4C9",
  input: "#C9C7BB",
  ring: "#0A84FF",
  success: "#16A34A",
  successSoft: "#E6F7EC",
  successForeground: "#14532D",
  warning: "#FDE68A",
  warningBorder: "#D9B94E",
  warningForeground: "#11161D",
  destructive: "#DC2626",
  destructiveSoft: "#FEE2E2",
  destructiveForeground: "#FFFFFF",
  info: "#0A84FF",
};

export const YORKSTEAD_DARK_TOKENS: ThemeSurfaceTokens = {
  background: "#11161D",
  foreground: "#F7F6F0",
  surface: "#171D26",
  surfaceRaised: "#1D2530",
  card: "#171D26",
  cardForeground: "#F7F6F0",
  popover: "#1D2530",
  popoverForeground: "#F7F6F0",
  primary: "#0A84FF",
  primaryForeground: "#FFFFFF",
  primaryText: "#54A9FF",
  primarySoft: "#102A45",
  secondary: "#1E2631",
  secondaryForeground: "#F7F6F0",
  muted: "#1E2631",
  mutedForeground: "#9AA4B2",
  accent: "#232C39",
  accentForeground: "#F7F6F0",
  border: "#2A3442",
  input: "#333F50",
  ring: "#0A84FF",
  success: "#16A34A",
  successSoft: "#0F291A",
  successForeground: "#6EE7A0",
  warning: "#FDE68A",
  warningBorder: "#A88B2B",
  warningForeground: "#11161D",
  destructive: "#EF4444",
  destructiveSoft: "#351418",
  destructiveForeground: "#FFFFFF",
  info: "#0A84FF",
};

export const THEME_CSS_VAR_MAP: Record<keyof ThemeSurfaceTokens, string> = {
  background: "--background",
  foreground: "--foreground",
  surface: "--surface",
  surfaceRaised: "--surface-raised",
  card: "--card",
  cardForeground: "--card-foreground",
  popover: "--popover",
  popoverForeground: "--popover-foreground",
  primary: "--primary",
  primaryForeground: "--primary-foreground",
  primaryText: "--primary-text",
  primarySoft: "--primary-soft",
  secondary: "--secondary",
  secondaryForeground: "--secondary-foreground",
  muted: "--muted",
  mutedForeground: "--muted-foreground",
  accent: "--accent",
  accentForeground: "--accent-foreground",
  border: "--border",
  input: "--input",
  ring: "--ring",
  success: "--success",
  successSoft: "--success-soft",
  successForeground: "--success-foreground",
  warning: "--warning",
  warningBorder: "--warning-border",
  warningForeground: "--warning-foreground",
  destructive: "--destructive",
  destructiveSoft: "--destructive-soft",
  destructiveForeground: "--destructive-foreground",
  info: "--info",
};
