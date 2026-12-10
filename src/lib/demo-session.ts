import type { NextRequest } from 'next/server';
import { eq } from 'drizzle-orm';
import { getAuthSecret, getRuntimeConfig } from '@/config/runtime';
import {
  DEMO_COOKIE_NAME,
  signDemoCookie,
  verifyDemoCookie,
  type DemoCookiePayload,
} from '@/lib/demo-cookie';
import { getDb, isDatabaseConfigured } from '@/db';
import {
  ensureSharedDemoYard,
  findActiveDemoYard,
  SHARED_DEMO_YARD_ID,
} from '@/db/reset-demo';
import { yards } from '@/db/schema';
import { ensureSchemaInitialized } from '@/db/seed';

export { DEMO_COOKIE_NAME, DEMO_SESSION_TTL_SECONDS } from '@/lib/demo-cookie';
export type { DemoCookiePayload } from '@/lib/demo-cookie';

export function createDemoCookieToken(yardId: string, expiresAt: Date): string {
  return signDemoCookie(
    { yardId, exp: Math.floor(expiresAt.getTime() / 1000) },
    getAuthSecret()
  );
}

export function readDemoCookie(request: NextRequest): DemoCookiePayload | null {
  return verifyDemoCookie(
    request.cookies.get(DEMO_COOKIE_NAME)?.value,
    getAuthSecret()
  );
}

/** Returns the yard bound to the signed visitor cookie in per-visitor demo mode. */
export async function getDemoYardId(request: NextRequest): Promise<string | null> {
  const payload = readDemoCookie(request);
  if (!payload) return null;
  const yard = await findActiveDemoYard(payload.yardId);
  return yard ? yard.id : null;
}

/**
 * Authoritative tenant resolver for all yard-scoped routes.
 * Never trusts a client-supplied yardId in any mode.
 */
export async function resolveYardId(request: NextRequest): Promise<string | null> {
  const config = getRuntimeConfig();

  if (config.isDemoMode) {
    if (config.demoIsolation === 'per-visitor') {
      return getDemoYardId(request);
    }
    return SHARED_DEMO_YARD_ID;
  }

  return config.clientYardId;
}

export async function getRequestYard(request: NextRequest) {
  if (!isDatabaseConfigured()) return null;

  const config = getRuntimeConfig();

  if (config.isDemoMode) {
    if (config.demoIsolation === 'per-visitor') {
      const yardId = await getDemoYardId(request);
      if (!yardId) return null;
      return findActiveDemoYard(yardId);
    }
    return ensureSharedDemoYard();
  }

  await ensureSchemaInitialized();
  const db = getDb();
  const [yard] = await db
    .select()
    .from(yards)
    .where(eq(yards.id, config.clientYardId))
    .limit(1);
  return yard ?? null;
}
