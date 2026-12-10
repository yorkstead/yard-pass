import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getRuntimeConfig } from '@/config/runtime';
import { isDatabaseConfigured } from '@/db';
import { createSessionToken, timingSafePinEqual } from '@/lib/server-auth';
import { getRequestYard } from '@/lib/demo-session';
import { rateLimit } from '@/lib/request-rate-limit';

const VerifyPinSchema = z.object({
  role: z.enum(['yard_tech', 'counter_manager']).default('yard_tech'),
  pin: z.string().trim().min(1).max(16),
  userName: z.string().trim().max(120).optional(),
});

function clientIp(request: NextRequest): string {
  return (
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    'unknown'
  );
}

export async function POST(request: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: 'Database not configured' }, { status: 503 });
  }

  if (!rateLimit(`verify-pin:${clientIp(request)}`, 20, 15 * 60 * 1000)) {
    return NextResponse.json(
      { error: 'Too many PIN attempts. Please wait before trying again.' },
      { status: 429 }
    );
  }

  try {
    const rawBody: unknown = await request.json();
    const parsed = VerifyPinSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Valid role and PIN are required.' }, { status: 400 });
    }

    const { role, pin } = parsed.data;
    const userName =
      parsed.data.userName && parsed.data.userName.length > 0
        ? parsed.data.userName
        : role === 'counter_manager'
          ? 'Counter Manager'
          : 'Yard Tech';

    const config = getRuntimeConfig();
    const yard = await getRequestYard(request);
    if (!yard) {
      const needsSession = config.isDemoMode && config.demoIsolation === 'per-visitor';
      return NextResponse.json(
        { error: needsSession ? 'Start a demo session first.' : 'Yard workspace not found.' },
        { status: needsSession ? 401 : 404 }
      );
    }

    const expectedPin = role === 'counter_manager' ? yard.managerPin : yard.techPin;
    if (!timingSafePinEqual(pin, expectedPin)) {
      return NextResponse.json({ error: 'Incorrect PIN.' }, { status: 401 });
    }

    const token = createSessionToken({ role, yardId: yard.id, userName });
    return NextResponse.json({
      token,
      role,
      yardId: yard.id,
      userName,
    });
  } catch (error) {
    console.error('PIN verification failed:', error);
    return NextResponse.json({ error: 'Authentication failed.' }, { status: 500 });
  }
}
