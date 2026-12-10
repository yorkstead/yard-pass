import type { NextRequest } from 'next/server';
import { DEFAULT_YARD_PROFILE } from '@/lib/yard-store';
import { getRuntimeMode, getSessionSecret } from '@/lib/runtime-mode';
import {
  DEMO_COOKIE_NAME,
  signDemoCookie,
  verifyDemoCookie,
  type DemoCookiePayload,
} from '@/lib/demo-cookie';
import { findActiveDemoYard } from '@/src/db/demo';
import { getDb, isDatabaseConfigured } from '@/src/db';
import { ensureDefaultYardSeeded } from '@/src/db/seed';
import { yards } from '@/src/db/schema';
import { eq } from 'drizzle-orm';

export { DEMO_COOKIE_NAME, DEMO_SESSION_TTL_SECONDS } from '@/lib/demo-cookie';
export type { DemoCookiePayload } from '@/lib/demo-cookie';

export function createDemoCookieToken(yardId: string, expiresAt: Date): string {
  return signDemoCookie(
    { yardId, exp: Math.floor(expiresAt.getTime() / 1000) },
    getSessionSecret()
  );
}

export function readDemoCookie(request: NextRequest): DemoCookiePayload | null {
  return verifyDemoCookie(
    request.cookies.get(DEMO_COOKIE_NAME)?.value,
    getSessionSecret()
  );
}

/** Returns the yard bound to the signed visitor cookie in hosted demo mode. */
export async function getDemoYardId(
  request: NextRequest
): Promise<string | null> {
  const payload = readDemoCookie(request);
  if (!payload) return null;
  const yard = await findActiveDemoYard(payload.yardId);
  return yard ? yard.id : null;
}

/**
 * One resolver for all yard-scoped routes.
 *
 * In hosted_demo the signed cookie is authoritative; any client-provided id
 * is ignored. Local mode keeps the original query/body behaviour. Production
 * uses the server-configured client yard id, never a request value.
 */
export async function resolveYardId(
  request: NextRequest,
  body?: Record<string, unknown>
): Promise<string | null> {
  const mode = getRuntimeMode();

  if (mode === 'hosted_demo') {
    return getDemoYardId(request);
  }

  if (mode === 'client_production') {
    return process.env.CLIENT_YARD_ID?.trim() || DEFAULT_YARD_PROFILE.id;
  }

  const bodyYardId =
    typeof body?.yardId === 'string' ? body.yardId.trim() : '';
  const queryYardId = request.nextUrl.searchParams.get('yardId')?.trim() || '';
  return bodyYardId || queryYardId || DEFAULT_YARD_PROFILE.id;
}

export async function getRequestYard(
  request: NextRequest,
  body?: Record<string, unknown>
) {
  if (!isDatabaseConfigured()) return null;

  const mode = getRuntimeMode();
  const yardId = await resolveYardId(request, body);
  if (!yardId) return null;

  if (mode === 'hosted_demo') {
    return findActiveDemoYard(yardId);
  }
  if (mode === 'local') {
    return ensureDefaultYardSeeded(yardId);
  }

  const db = getDb();
  const [yard] = await db.select().from(yards).where(eq(yards.id, yardId)).limit(1);
  return yard ?? null;
}

export function isHostedDemo(request: NextRequest): boolean {
  return getRuntimeMode() === 'hosted_demo' && Boolean(readDemoCookie(request));
}
