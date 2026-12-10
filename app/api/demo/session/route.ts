import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { isDatabaseConfigured } from '@/src/db';
import { createDemoYard, findActiveDemoYard, purgeExpiredDemoYards } from '@/src/db/demo';
import {
  createDemoCookieToken,
  DEMO_COOKIE_NAME,
  DEMO_SESSION_TTL_SECONDS,
  readDemoCookie,
} from '@/lib/demo-session';
import { assertRuntimeEnvironment, getRuntimeMode } from '@/lib/runtime-mode';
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
  assertRuntimeEnvironment();
  if (getRuntimeMode() !== 'hosted_demo') {
    return NextResponse.json({ error: 'Not found.' }, { status: 404 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: 'Demo database is unavailable.' }, { status: 503 });
  }

  if (!rateLimit(`demo-session:${clientIp(request)}`, 10, 60 * 60 * 1000)) {
    return NextResponse.json(
      { error: 'Demo session limit reached. Try again later.' },
      { status: 429 }
    );
  }

  try {
    await purgeExpiredDemoYards();

    const cookiePayload = readDemoCookie(request);
    if (cookiePayload) {
      const activeYard = await findActiveDemoYard(cookiePayload.yardId);
      if (activeYard) {
        const response = NextResponse.json({
          yardId: activeYard.id,
          reused: true,
        });
        response.cookies.set(DEMO_COOKIE_NAME, createDemoCookieToken(activeYard.id, new Date(cookiePayload.exp * 1000)), {
          httpOnly: true,
          secure: true,
          sameSite: 'lax',
          path: '/',
          maxAge: Math.max(0, cookiePayload.exp - Math.floor(Date.now() / 1000)),
        });
        return response;
      }
    }

    const yardId = await createDemoYard();
    const expiresAt = new Date(Date.now() + DEMO_SESSION_TTL_SECONDS * 1000);
    const response = NextResponse.json({ yardId, reused: false }, { status: 201 });
    response.cookies.set(DEMO_COOKIE_NAME, createDemoCookieToken(yardId, expiresAt), {
      httpOnly: true,
      secure: true,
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
    // Keep details out of logs: request data may contain visitor-entered information.
    console.error('Demo session creation failed.');
    return NextResponse.json({ error: 'Unable to start a demo session.' }, { status: 500 });
  }
}

export function newDemoSessionId(): string {
  return crypto.randomBytes(8).toString('hex');
}

