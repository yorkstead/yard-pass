import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { getDb, isDatabaseConfigured } from '@/src/db';
import { yards } from '@/src/db/schema';
import { createSessionToken, timingSafePinEqual } from '@/lib/server-auth';
import { getRequestYard } from '@/lib/demo-session';
import { getRuntimeMode } from '@/lib/runtime-mode';

export async function POST(request: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: 'Database not configured' }, { status: 503 });
  }

  try {
    const body = await request.json();
    const role = body.role === 'counter_manager' ? 'counter_manager' : 'yard_tech';
    const pin = typeof body.pin === 'string' ? body.pin.trim() : '';
    const userName =
      typeof body.userName === 'string' && body.userName.trim()
        ? body.userName.trim().slice(0, 120)
        : role === 'counter_manager'
          ? 'Counter Manager'
          : 'Yard Tech';

    if (!pin || pin.length > 16) {
      return NextResponse.json({ error: 'PIN is required.' }, { status: 400 });
    }

    const yard = await getRequestYard(request, body);
    if (!yard) {
      return NextResponse.json(
        { error: getRuntimeMode() === 'hosted_demo' ? 'Start a demo session first.' : 'Yard workspace not found.' },
        { status: getRuntimeMode() === 'hosted_demo' ? 401 : 404 }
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
