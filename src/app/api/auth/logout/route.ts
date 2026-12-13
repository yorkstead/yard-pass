import { NextRequest, NextResponse } from 'next/server';
import { buildClearSessionCookieHeader, revokeStaffSession } from '@/lib/auth/session';

export async function POST(request: NextRequest) {
  await revokeStaffSession(request);
  const isHttps = new URL(request.url).protocol === 'https:';
  return NextResponse.json(
    { ok: true },
    {
      status: 200,
      headers: {
        'Set-Cookie': buildClearSessionCookieHeader(process.env.NODE_ENV === 'production' && isHttps),
        'Cache-Control': 'no-store',
      },
    }
  );
}
