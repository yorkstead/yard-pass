import { NextRequest, NextResponse } from 'next/server';
import { getRuntimeConfig } from '@/config/runtime';
import { requireStaffSession } from '@/lib/auth/guards';

export async function GET(request: NextRequest) {
  const config = getRuntimeConfig();
  if (config.isDemoMode) {
    return NextResponse.json({ authenticated: false, mode: config.appMode }, { status: 200 });
  }
  const auth = await requireStaffSession(request);
  if (!auth.ok) return auth.response;
  return NextResponse.json(
    {
      authenticated: true,
      user: {
        id: auth.session.userId,
        email: auth.session.email,
        displayName: auth.session.displayName,
        yardId: auth.session.yardId,
        role: auth.session.role,
      },
    },
    { status: 200, headers: { 'Cache-Control': 'no-store' } }
  );
}
