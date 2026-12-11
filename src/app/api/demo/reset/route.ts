import { NextRequest, NextResponse } from 'next/server';
import { assertRuntimeEnvironment } from '@/config/runtime';
import { isDatabaseConfigured } from '@/db';
import {
  DemoModeDisabledError,
  findActiveDemoYard,
  resetPerVisitorDemoYard,
  resetSharedDemoYard,
} from '@/db/reset-demo';
import {
  createDemoCookieToken,
  DEMO_COOKIE_NAME,
  DEMO_SESSION_TTL_SECONDS,
  readDemoCookie,
} from '@/lib/demo-session';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  let config;
  try {
    config = assertRuntimeEnvironment();
  } catch {
    return NextResponse.json({ error: 'Server auth configuration missing.' }, { status: 500 });
  }

  if (!config.isDemoMode) {
    return NextResponse.json(
      { error: 'Demo reset is disabled outside demo modes.' },
      { status: 403 }
    );
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: 'Demo database is unavailable.' }, { status: 503 });
  }

  if (config.demoIsolation === 'shared') {
    try {
      const yardId = await resetSharedDemoYard();
      return NextResponse.json({ yardId, reset: true });
    } catch (error) {
      if (error instanceof DemoModeDisabledError) {
        return NextResponse.json({ error: error.message }, { status: 403 });
      }
      if (error instanceof Error && error.message === 'RESET_COOLDOWN') {
        return NextResponse.json(
          { error: 'Please wait before resetting the demo again.' },
          { status: 429 }
        );
      }
      console.error('Shared demo reset failed.');
      return NextResponse.json({ error: 'Unable to reset the demo.' }, { status: 500 });
    }
  }

  const session = readDemoCookie(request);
  if (!session) {
    return NextResponse.json({ error: 'Start a demo session first.' }, { status: 401 });
  }

  const activeYard = await findActiveDemoYard(session.yardId);
  if (!activeYard) {
    return NextResponse.json(
      { error: 'Demo session expired. Reload to start a new one.' },
      { status: 401 }
    );
  }

  try {
    const freshYardId = await resetPerVisitorDemoYard(activeYard.id);
    const expiresAt = new Date(Date.now() + DEMO_SESSION_TTL_SECONDS * 1000);
    const response = NextResponse.json({ yardId: freshYardId, reset: true });
    response.cookies.set(
      DEMO_COOKIE_NAME,
      createDemoCookieToken(freshYardId, expiresAt),
      {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: DEMO_SESSION_TTL_SECONDS,
      }
    );
    return response;
  } catch (error) {
    if (error instanceof DemoModeDisabledError) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }
    if (error instanceof Error && error.message === 'RESET_COOLDOWN') {
      return NextResponse.json(
        { error: 'Please wait before resetting the demo again.' },
        { status: 429 }
      );
    }
    if (error instanceof Error && error.message === 'DEMO_SESSION_EXPIRED') {
      return NextResponse.json(
        { error: 'Demo session expired. Reload to start a new one.' },
        { status: 401 }
      );
    }
    console.error('Demo reset failed.');
    return NextResponse.json({ error: 'Unable to reset the demo.' }, { status: 500 });
  }
}
