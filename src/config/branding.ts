import { z } from 'zod';

export const TerminologySchema = z.object({
  yard: z.string().min(1),
  tech: z.string().min(1),
  manager: z.string().min(1),
  contract: z.string().min(1),
  walkaround: z.string().min(1),
  settlement: z.string().min(1),
});

export type Terminology = z.infer<typeof TerminologySchema>;

export const DEFAULT_TERMINOLOGY: Terminology = {
  yard: 'Yard',
  tech: 'Yard Tech',
  manager: 'Counter Manager',
  contract: 'Rental Agreement',
  walkaround: 'Walkaround',
  settlement: 'Settlement Certificate',
};

export interface PublicBranding {
  appName: string;
  appInitials: string;
  clientName: string;
  supportPhone: string;
  supportEmail: string;
  yardAddress: string;
  tradeType: string;
  terms: Terminology;
}

export function getAppInitials(appName: string): string {
  const cleaned = appName.trim();
  if (!cleaned) return 'YP';
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  const capitals = cleaned.match(/[A-Z]/g);
  if (capitals && capitals.length >= 2) {
    return `${capitals[0]}${capitals[1]}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}

export function parseTerminology(rawTerms: string | undefined): Terminology {
  if (!rawTerms || !rawTerms.trim()) {
    return { ...DEFAULT_TERMINOLOGY };
  }
  try {
    const parsedJson: unknown = JSON.parse(rawTerms);
    const result = TerminologySchema.partial().safeParse(parsedJson);
    if (!result.success) {
      return { ...DEFAULT_TERMINOLOGY };
    }
    return {
      ...DEFAULT_TERMINOLOGY,
      ...result.data,
    };
  } catch {
    return { ...DEFAULT_TERMINOLOGY };
  }
}

export function getPublicBranding(
  env: Record<string, string | undefined> = {
    NEXT_PUBLIC_APP_NAME: process.env.NEXT_PUBLIC_APP_NAME,
    NEXT_PUBLIC_CLIENT_NAME: process.env.NEXT_PUBLIC_CLIENT_NAME,
    NEXT_PUBLIC_SUPPORT_PHONE: process.env.NEXT_PUBLIC_SUPPORT_PHONE,
    NEXT_PUBLIC_SUPPORT_EMAIL: process.env.NEXT_PUBLIC_SUPPORT_EMAIL,
    NEXT_PUBLIC_YARD_ADDRESS: process.env.NEXT_PUBLIC_YARD_ADDRESS,
    NEXT_PUBLIC_TRADE_TYPE: process.env.NEXT_PUBLIC_TRADE_TYPE,
    NEXT_PUBLIC_TERMS: process.env.NEXT_PUBLIC_TERMS,
  }
): PublicBranding {
  const appName = env.NEXT_PUBLIC_APP_NAME?.trim() || 'YardPass';
  return {
    appName,
    appInitials: getAppInitials(appName),
    clientName: env.NEXT_PUBLIC_CLIENT_NAME?.trim() || 'Example Yard Rentals (Demo)',
    supportPhone: env.NEXT_PUBLIC_SUPPORT_PHONE?.trim() || '303-555-0100',
    supportEmail: env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim() || 'counter@example.com',
    yardAddress: env.NEXT_PUBLIC_YARD_ADDRESS?.trim() || '9876 W Colfax Ave, Lakewood, CO 80215',
    tradeType: env.NEXT_PUBLIC_TRADE_TYPE?.trim() || 'Equipment Rental Yard',
    terms: parseTerminology(env.NEXT_PUBLIC_TERMS),
  };
}
