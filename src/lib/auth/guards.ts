import { NextResponse } from 'next/server';
import { getAuthSecret, getRuntimeConfig } from '@/config/runtime';
import { readStaffSession, type StaffSession, type YardRole } from './session';

export function requireYardRole(
  session: StaffSession,
  allowed: readonly YardRole[]
): NextResponse | null {
  if (allowed.includes(session.role)) return null;
  return NextResponse.json(
    { error: 'Insufficient permissions for this action.' },
    { status: 403, headers: { 'Cache-Control': 'no-store' } }
  );
}

export async function requireStaffSession(
  request: Request,
  allowedRoles?: readonly YardRole[]
): Promise<{ ok: true; session: StaffSession } | { ok: false; response: NextResponse }> {
  const config = getRuntimeConfig();
  if (!getAuthSecret() && !config.isDemoMode) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Staff authentication is not configured.' },
        { status: 503, headers: { 'Cache-Control': 'no-store' } }
      ),
    };
  }
  const session = await readStaffSession(request);
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Staff sign-in required.' },
        { status: 401, headers: { 'Cache-Control': 'no-store' } }
      ),
    };
  }
  if (allowedRoles) {
    const forbidden = requireYardRole(session, allowedRoles);
    if (forbidden) return { ok: false, response: forbidden };
  }
  return { ok: true, session };
}
