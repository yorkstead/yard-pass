import { NextRequest, NextResponse } from 'next/server';
import { assertRuntimeEnvironment } from '@/config/runtime';
import { isDatabaseConfigured } from '@/db';
import {
  createDemoYard,
  ensureSharedDemoYard,
  findActiveDemoYard,
  purgeExpiredDemoYards,
} from '@/db/reset-demo';
import {
  createDemoCookieToken,
  DEMO_COOKIE_NAME,
  DEMO_SESSION_TTL_SECONDS,
  readDemoCookie,
} from '@/lib/demo-session';
import { rateLimit } from '@/lib/request-rate-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function clientIp(request: NextRequest): string {
  return (
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    'unknown'
  );
}

export async function POST(request: NextRequest) {
  let config;
  try {
    config = assertRuntimeEnvironment();
  } catch {
    return NextResponse.json({ error: 'Server auth configuration missing.' }, { status: 500 });
  }

  if (!config.isDemoMode) {
    return NextResponse.json({ error: 'Demo mode is disabled.' }, { status: 403 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: 'Demo database is unavailable.' }, { status: 503 });
  }

  if (config.demoIsolation === 'shared') {
    try {
      const yard = await ensureSharedDemoYard();
      return NextResponse.json({
        yardId: yard.id,
        isolation: 'shared',
        reused: true,
      });
    } catch {
      console.error('Shared demo session initialization failed.');
      return NextResponse.json({ error: 'Unable to initialize demo yard.' }, { status: 500 });
    }
  }

  if (!rateLimit(`demo-session:${clientIp(request)}`, 10, 60 * 60 * 1000)) {
    return NextResponse.json(
      { error: 'Demo session limit reached. Try again later.' },
      { status: 429 }
    );
  }

  try {
    await purgeExpiredDemoYards();

    const secureCookie = process.env.NODE_ENV === 'production';
    const cookiePayload = readDemoCookie(request);
    if (cookiePayload) {
      const activeYard = await findActiveDemoYard(cookiePayload.yardId);
      if (activeYard) {
        const response = NextResponse.json({
          yardId: activeYard.id,
          isolation: 'per-visitor',
          reused: true,
        });
        response.cookies.set(
          DEMO_COOKIE_NAME,
          createDemoCookieToken(activeYard.id, new Date(cookiePayload.exp * 1000)),
          {
            httpOnly: true,
            secure: secureCookie,
            sameSite: 'lax',
            path: '/',
            maxAge: Math.max(0, cookiePayload.exp - Math.floor(Date.now() / 1000)),
          }
        );
        return response;
      }
    }

    const yardId = await createDemoYard();
    const expiresAt = new Date(Date.now() + DEMO_SESSION_TTL_SECONDS * 1000);
    const response = NextResponse.json(
      { yardId, isolation: 'per-visitor', reused: false },
      { status: 201 }
    );
    response.cookies.set(DEMO_COOKIE_NAME, createDemoCookieToken(yardId, expiresAt), {
      httpOnly: true,
      secure: secureCookie,
      sameSite: 'lax',
      path: '/',
      maxAge: DEMO_SESSION_TTL_SECONDS,
    });
    return response;
  } catch (error) {
    if (error instanceof Error && error.message === 'DEMO_CAP_REACHED') {
      return NextResponse.json(
        { error: 'The demo is at capacity. Please try again later.' },
        { status: 503 }
      );
    }
    console.error(
      'Demo session creation failed:',
      error instanceof Error ? error.message : String(error)
    );
    return NextResponse.json({ error: 'Unable to start a demo session.' }, { status: 500 });
  }
}
