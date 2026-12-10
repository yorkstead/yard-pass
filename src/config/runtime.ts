import { z } from 'zod';
import {
  DEFAULT_TERMINOLOGY,
  TerminologySchema,
  getAppInitials,
  getPublicBranding,
  parseTerminology,
  type PublicBranding,
  type Terminology,
} from './branding';

export {
  DEFAULT_TERMINOLOGY,
  TerminologySchema,
  getAppInitials,
  getPublicBranding,
  parseTerminology,
  type PublicBranding,
  type Terminology,
};

export const AppModeSchema = z.enum([
  'public-demo',
  'client-demo',
  'production',
  'self-hosted',
]);
export type AppMode = z.infer<typeof AppModeSchema>;

export const DbDriverSchema = z.enum(['postgres', 'neon']);
export type DbDriver = z.infer<typeof DbDriverSchema>;

export const DemoIsolationSchema = z.enum(['per-visitor', 'shared']);
export type DemoIsolation = z.infer<typeof DemoIsolationSchema>;

export const PhotoStorageProviderSchema = z.enum(['r2', 'local', 'disabled']);
export type PhotoStorageProvider = z.infer<typeof PhotoStorageProviderSchema>;

export interface RuntimeConfig {
  appMode: AppMode;
  isDemoMode: boolean;
  dbDriver: DbDriver;
  demoIsolation: DemoIsolation | null;
  photoStorageProvider: PhotoStorageProvider;
  photoStorageDir: string;
  clientYardId: string;
  enableOfflineShell: boolean;
  branding: PublicBranding;
}

const LOCAL_DEV_FALLBACK_SECRET = 'yardpass-local-development-session-secret';

function mapLegacyAppMode(rawLegacy: string | undefined): AppMode | undefined {
  const trimmed = rawLegacy?.trim();
  if (!trimmed) return undefined;
  if (trimmed === 'hosted_demo' || trimmed === 'local') return 'public-demo';
  if (trimmed === 'client_production') return 'production';
  return undefined;
}

function hasR2Credentials(env: Record<string, string | undefined>): boolean {
  return Boolean(
    env.R2_ACCOUNT_ID?.trim() &&
      env.R2_ACCESS_KEY_ID?.trim() &&
      env.R2_SECRET_ACCESS_KEY?.trim() &&
      env.R2_BUCKET_NAME?.trim()
  );
}

export function parseRuntimeConfig(
  env: Record<string, string | undefined> = process.env
): RuntimeConfig {
  const rawMode = env.APP_MODE?.trim();
  const resolvedModeInput = rawMode || mapLegacyAppMode(env.APP_RUNTIME_MODE) || 'public-demo';
  const appMode = AppModeSchema.parse(resolvedModeInput);
  const isDemoMode = appMode === 'public-demo' || appMode === 'client-demo';

  const rawDriver = env.DB_DRIVER?.trim() || 'postgres';
  const dbDriver = DbDriverSchema.parse(rawDriver);

  let demoIsolation: DemoIsolation | null = null;
  if (isDemoMode) {
    const rawIsolation = env.DEMO_ISOLATION?.trim();
    demoIsolation = rawIsolation
      ? DemoIsolationSchema.parse(rawIsolation)
      : appMode === 'public-demo'
        ? 'per-visitor'
        : 'shared';
  }

  const rawPhotoProvider = env.PHOTO_STORAGE_PROVIDER?.trim();
  let photoStorageProvider: PhotoStorageProvider;
  if (rawPhotoProvider) {
    photoStorageProvider = PhotoStorageProviderSchema.parse(rawPhotoProvider);
  } else if (hasR2Credentials(env)) {
    photoStorageProvider = 'r2';
  } else if (appMode === 'self-hosted') {
    photoStorageProvider = 'local';
  } else {
    photoStorageProvider = 'disabled';
  }

  const photoStorageDir = env.PHOTO_STORAGE_DIR?.trim() || '/data/photos';
  const clientYardId = env.CLIENT_YARD_ID?.trim() || 'yard-primary';
  const enableOfflineShell = env.ENABLE_OFFLINE_SHELL?.trim() === 'true';

  return {
    appMode,
    isDemoMode,
    dbDriver,
    demoIsolation,
    photoStorageProvider,
    photoStorageDir,
    clientYardId,
    enableOfflineShell,
    branding: getPublicBranding(env),
  };
}

export function getRuntimeConfig(): RuntimeConfig {
  return parseRuntimeConfig(process.env);
}

export function isDemoMode(
  env: Record<string, string | undefined> = process.env
): boolean {
  return parseRuntimeConfig(env).isDemoMode;
}

export function getAuthSecret(
  env: Record<string, string | undefined> = process.env
): string {
  const config = parseRuntimeConfig(env);
  const configured = env.AUTH_SECRET?.trim() || env.SESSION_SECRET?.trim() || '';
  const isHostedOrProd =
    !config.isDemoMode || env.NODE_ENV === 'production' || Boolean(env.VERCEL);

  if (configured) {
    if (isHostedOrProd && configured.length < 16) {
      throw new Error(
        'AUTH_SECRET (or SESSION_SECRET) must be at least 16 characters in production, self-hosted, or hosted demo environments.'
      );
    }
    return configured;
  }

  if (isHostedOrProd) {
    throw new Error(
      'AUTH_SECRET (or SESSION_SECRET) is required in production, self-hosted, or hosted demo environments.'
    );
  }

  return LOCAL_DEV_FALLBACK_SECRET;
}

export function assertRuntimeEnvironment(
  env: Record<string, string | undefined> = process.env
): RuntimeConfig {
  const config = parseRuntimeConfig(env);
  void getAuthSecret(env);
  return config;
}
