import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { and, eq, isNull } from 'drizzle-orm';
import { getDb, isDatabaseConfigured } from '@/db';
import { sessions, users } from '@/db/schema';

export const STAFF_SESSION_COOKIE = 'yp_session';
export const STAFF_SESSION_ABSOLUTE_TTL_MS = 30 * 24 * 60 * 60 * 1000;
export const STAFF_SESSION_IDLE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export const YARD_ROLES = ['yard_tech', 'counter_manager', 'owner'] as const;
export type YardRole = (typeof YARD_ROLES)[number];

export interface StaffSession {
  sessionId: string;
  userId: string;
  yardId: string;
  role: YardRole;
  email: string;
  displayName: string;
}

export function isYardRole(value: unknown): value is YardRole {
  return typeof value === 'string' && (YARD_ROLES as readonly string[]).includes(value);
}

export function hashSessionToken(rawToken: string): string {
  return createHash('sha256').update(rawToken).digest('hex');
}

export function generateSessionToken(): string {
  return randomBytes(32).toString('base64url');
}

export function parseCookieValue(cookieHeader: string | null, name: string): string | null {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(';')) {
    const eqIdx = part.indexOf('=');
    if (eqIdx <= 0) continue;
    if (part.slice(0, eqIdx).trim() === name) {
      const val = part.slice(eqIdx + 1).trim();
      return val ? decodeURIComponent(val) : null;
    }
  }
  return null;
}

export function isStaffSessionActive(
  row: { expiresAt: Date; lastSeenAt: Date; revokedAt: Date | null; disabledAt: Date | null },
  now = new Date()
): boolean {
  if (row.revokedAt || row.disabledAt) return false;
  if (row.expiresAt.getTime() <= now.getTime()) return false;
  if (now.getTime() - row.lastSeenAt.getTime() > STAFF_SESSION_IDLE_TTL_MS) return false;
  return true;
}

export async function createStaffSession(input: {
  userId: string;
  yardId: string;
  role: YardRole;
  now?: Date;
}): Promise<string> {
  const now = input.now ?? new Date();
  const rawToken = generateSessionToken();
  const tokenHash = hashSessionToken(rawToken);
  const expiresAt = new Date(now.getTime() + STAFF_SESSION_ABSOLUTE_TTL_MS);
  const db = getDb();
  await db.insert(sessions).values({
    id: randomUUID(),
    tokenHash,
    userId: input.userId,
    yardId: input.yardId,
    role: input.role,
    createdAt: now,
    lastSeenAt: now,
    expiresAt,
  });
  return rawToken;
}

export async function readStaffSession(request: Request, now = new Date()): Promise<StaffSession | null> {
  if (!isDatabaseConfigured()) return null;
  const rawToken = parseCookieValue(request.headers.get('cookie'), STAFF_SESSION_COOKIE);
  if (!rawToken) return null;
  const tokenHash = hashSessionToken(rawToken);
  const db = getDb();
  const rows = await db
    .select({
      sessionId: sessions.id,
      userId: sessions.userId,
      yardId: sessions.yardId,
      role: sessions.role,
      expiresAt: sessions.expiresAt,
      lastSeenAt: sessions.lastSeenAt,
      revokedAt: sessions.revokedAt,
      email: users.email,
      displayName: users.displayName,
      disabledAt: users.disabledAt,
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(and(eq(sessions.tokenHash, tokenHash), isNull(sessions.revokedAt)))
    .limit(1);

  const match = rows[0];
  if (!match || !isYardRole(match.role) || !isStaffSessionActive(match, now)) {
    return null;
  }

  await db.update(sessions).set({ lastSeenAt: now }).where(eq(sessions.id, match.sessionId));

  return {
    sessionId: match.sessionId,
    userId: match.userId,
    yardId: match.yardId,
    role: match.role,
    email: match.email,
    displayName: match.displayName,
  };
}

export async function revokeStaffSession(request: Request): Promise<void> {
  if (!isDatabaseConfigured()) return;
  const rawToken = parseCookieValue(request.headers.get('cookie'), STAFF_SESSION_COOKIE);
  if (!rawToken) return;
  const tokenHash = hashSessionToken(rawToken);
  const db = getDb();
  await db
    .update(sessions)
    .set({ revokedAt: new Date() })
    .where(and(eq(sessions.tokenHash, tokenHash), isNull(sessions.revokedAt)));
}

export function buildSessionCookieHeader(rawToken: string, secure: boolean): string {
  const maxAge = Math.floor(STAFF_SESSION_ABSOLUTE_TTL_MS / 1000);
  const parts = [
    `${STAFF_SESSION_COOKIE}=${encodeURIComponent(rawToken)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAge}`,
  ];
  if (secure) parts.push('Secure');
  return parts.join('; ');
}

export function buildClearSessionCookieHeader(secure: boolean): string {
  const parts = [`${STAFF_SESSION_COOKIE}=`, 'Path=/', 'HttpOnly', 'SameSite=Lax', 'Max-Age=0'];
  if (secure) parts.push('Secure');
  return parts.join('; ');
}
