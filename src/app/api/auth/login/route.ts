import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { getRuntimeConfig } from '@/config/runtime';
import { getDb, isDatabaseConfigured } from '@/db';
import { memberships, users } from '@/db/schema';
import {
  isPinLocked,
  nextPinFailureState,
  verifyPassword,
  verifyPin,
} from '@/lib/auth/password';
import {
  buildSessionCookieHeader,
  createStaffSession,
  isYardRole,
} from '@/lib/auth/session';

const LoginSchema = z
  .object({
    email: z.string().trim().email().max(255),
    password: z.string().min(1).max(256).optional(),
    pin: z.string().regex(/^\d{4,8}$/).optional(),
  })
  .refine((d) => Boolean(d.password || d.pin), {
    message: 'Password or PIN is required.',
  });

export async function POST(request: NextRequest) {
  const config = getRuntimeConfig();
  if (config.isDemoMode) {
    return NextResponse.json({ error: 'Staff login is disabled in demo mode.' }, { status: 404 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: 'Database not configured.' }, { status: 503 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }
  const parsed = LoginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Valid email and password or PIN required.' }, { status: 400 });
  }

  const db = getDb();
  const normalizedEmail = parsed.data.email.trim().toLowerCase();
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.email, normalizedEmail))
    .limit(1);

  if (!user || user.disabledAt) {
    return NextResponse.json({ error: 'Invalid credentials.' }, { status: 401 });
  }

  const now = new Date();
  if (parsed.data.pin) {
    if (isPinLocked(user.pinLockedUntil, now)) {
      return NextResponse.json(
        { error: 'Too many failed PIN attempts. Try again later or use your password.' },
        { status: 429 }
      );
    }
    if (!verifyPin(parsed.data.pin, user.pinHash)) {
      const nextState = nextPinFailureState(user.failedPinAttempts, now);
      await db
        .update(users)
        .set({
          failedPinAttempts: nextState.failedPinAttempts,
          pinLockedUntil: nextState.pinLockedUntil,
        })
        .where(eq(users.id, user.id));
      return NextResponse.json(
        {
          error: nextState.lockedNow
            ? 'Too many failed PIN attempts. Locked for 15 minutes.'
            : 'Invalid credentials.',
        },
        { status: nextState.lockedNow ? 429 : 401 }
      );
    }
    await db
      .update(users)
      .set({ failedPinAttempts: 0, pinLockedUntil: null })
      .where(eq(users.id, user.id));
  } else if (!verifyPassword(parsed.data.password ?? '', user.passwordHash)) {
    return NextResponse.json({ error: 'Invalid credentials.' }, { status: 401 });
  }

  const userMemberships = await db
    .select()
    .from(memberships)
    .where(eq(memberships.userId, user.id))
    .limit(1);
  const membership = userMemberships[0];
  if (!membership || !isYardRole(membership.role)) {
    return NextResponse.json({ error: 'No active yard membership.' }, { status: 403 });
  }

  const rawToken = await createStaffSession({
    userId: user.id,
    yardId: membership.yardId,
    role: membership.role,
    now,
  });

  const isHttps = new URL(request.url).protocol === 'https:';
  return NextResponse.json(
    {
      user: {
        id: user.id,
        email: user.email,
        displayName: user.displayName,
        yardId: membership.yardId,
        role: membership.role,
      },
    },
    {
      status: 200,
      headers: {
        'Set-Cookie': buildSessionCookieHeader(rawToken, process.env.NODE_ENV === 'production' && isHttps),
        'Cache-Control': 'no-store',
      },
    }
  );
}
