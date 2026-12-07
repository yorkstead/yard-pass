import { NextResponse } from 'next/server';
import { authenticateStaff } from '@/lib/db/repo/tenants';
import { createSession, setSessionCookie } from '@/lib/auth/session';

export async function POST(request: Request) {
  let body: { tenantSlug?: string; email?: string; password?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }

  const tenantSlug = body.tenantSlug?.trim();
  const email = body.email?.trim();
  const password = body.password ?? '';

  if (!tenantSlug || !email || !password) {
    return NextResponse.json({ error: 'Yard, email and password are required.' }, { status: 400 });
  }

  const user = await authenticateStaff(tenantSlug, email, password);
  if (!user) {
    return NextResponse.json({ error: 'Those sign-in details were not accepted.' }, { status: 401 });
  }

  const { token, expiresAt } = await createSession(user.userId, user.tenantId);
  await setSessionCookie(token, expiresAt);

  return NextResponse.json({
    user: {
      email: user.email,
      displayName: user.displayName,
      role: user.role,
      tenantId: user.tenantId,
    },
  });
}
