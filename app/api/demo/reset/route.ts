import { NextRequest, NextResponse } from 'next/server';
import { isDatabaseConfigured } from '@/src/db';
import { findActiveDemoYard, resetDemoYard } from '@/src/db/demo';
import {
  createDemoCookieToken,
  DEMO_COOKIE_NAME,
  DEMO_SESSION_TTL_SECONDS,
  readDemoCookie,
} from '@/lib/demo-session';
import { assertRuntimeEnvironment, getRuntimeMode } from '@/lib/runtime-mode';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  assertRuntimeEnvironment();
  if (getRuntimeMode() !== 'hosted_demo') {
    return NextResponse.json({ error: 'Not found.' }, { status: 404 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: 'Demo database is unavailable.' }, { status: 503 });
  }

  const session = readDemoCookie(request);
  if (!session) {
    return NextResponse.json({ error: 'Start a demo session first.' }, { status: 401 });
  }

  const activeYard = await findActiveDemoYard(session.yardId);
  if (!activeYard) {
    return NextResponse.json({ error: 'Demo session expired. Reload to start a new one.' }, { status: 401 });
  }

  try {
    const freshYardId = await resetDemoYard(activeYard.id);
    const expiresAt = new Date(Date.now() + DEMO_SESSION_TTL_SECONDS * 1000);
    const response = NextResponse.json({ yardId: freshYardId });
    response.cookies.set(DEMO_COOKIE_NAME, createDemoCookieToken(freshYardId, expiresAt), {
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      path: '/',
      maxAge: DEMO_SESSION_TTL_SECONDS,
    });
    return response;
  } catch (error) {
    if (error instanceof Error && error.message === 'RESET_COOLDOWN') {
      return NextResponse.json({ error: 'Please wait before resetting the demo again.' }, { status: 429 });
    }
    if (error instanceof Error && error.message === 'DEMO_SESSION_EXPIRED') {
      return NextResponse.json({ error: 'Demo session expired. Reload to start a new one.' }, { status: 401 });
    }
    console.error('Demo reset failed.');
    return NextResponse.json({ error: 'Unable to reset the demo.' }, { status: 500 });
  }
}

