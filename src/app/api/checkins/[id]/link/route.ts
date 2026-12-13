import { randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { and, desc, eq, isNull } from 'drizzle-orm';
import { getRuntimeConfig } from '@/config/runtime';
import { getDb, isDatabaseConfigured } from '@/db';
import { auditEvents, signLinks } from '@/db/schema';
import { getScopedCheckIn } from '@/db/scoped';
import { requireStaffSession } from '@/lib/auth/guards';
import { getRequestYard } from '@/lib/demo-session';
import { hashSignToken, newSignToken } from '@/lib/domain/tokens';

const DEFAULT_LINK_TTL_DAYS = 14;

async function resolveScope(request: NextRequest) {
  const config = getRuntimeConfig();
  if (config.isDemoMode) {
    const yard = await getRequestYard(request);
    return yard ? { yardId: yard.id, userId: null as string | null } : null;
  }
  const auth = await requireStaffSession(request);
  if (!auth.ok) return auth.response;
  return { yardId: auth.session.yardId, userId: auth.session.userId };
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: 'Database not configured' }, { status: 503 });
  }
  const scope = await resolveScope(request);
  if (!scope) return NextResponse.json({ error: 'Workspace not found' }, { status: 404 });
  if (scope instanceof NextResponse) return scope;

  const { id } = await context.params;
  const checkIn = await getScopedCheckIn(id, scope.yardId);
  if (!checkIn) return NextResponse.json({ error: 'Check-in not found' }, { status: 404 });

  const db = getDb();
  const active = await db
    .select()
    .from(signLinks)
    .where(
      and(
        eq(signLinks.checkInId, checkIn.id),
        eq(signLinks.yardId, scope.yardId),
        isNull(signLinks.revokedAt)
      )
    )
    .orderBy(desc(signLinks.createdAt))
    .limit(1);

  return NextResponse.json({
    activeLink: active[0]
      ? {
          id: active[0].id,
          expiresAt: active[0].expiresAt.toISOString(),
          usedAt: active[0].usedAt?.toISOString() ?? null,
          decision: active[0].decision,
        }
      : null,
  });
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: 'Database not configured' }, { status: 503 });
  }
  const scope = await resolveScope(request);
  if (!scope) return NextResponse.json({ error: 'Workspace not found' }, { status: 404 });
  if (scope instanceof NextResponse) return scope;

  const { id } = await context.params;
  const checkIn = await getScopedCheckIn(id, scope.yardId);
  if (!checkIn) return NextResponse.json({ error: 'Check-in not found' }, { status: 404 });
  if (checkIn.isLocked) {
    return NextResponse.json({ error: 'Check-in is already locked.' }, { status: 409 });
  }

  const now = new Date();
  const expiresAt = new Date(now.getTime() + DEFAULT_LINK_TTL_DAYS * 24 * 60 * 60 * 1000);
  const rawToken = newSignToken();
  const tokenHash = hashSignToken(rawToken);
  const db = getDb();

  await db
    .update(signLinks)
    .set({ revokedAt: now })
    .where(and(eq(signLinks.checkInId, checkIn.id), isNull(signLinks.revokedAt)));

  const [created] = await db
    .insert(signLinks)
    .values({
      id: `lnk-${randomUUID()}`,
      yardId: scope.yardId,
      checkInId: checkIn.id,
      tokenHash,
      expiresAt,
    })
    .returning();

  await db.insert(auditEvents).values({
    id: `aud-${randomUUID()}`,
    yardId: scope.yardId,
    checkInId: checkIn.id,
    actorUserId: scope.userId,
    actorType: 'staff',
    eventType: 'sign_link_issued',
    snapshotHash: checkIn.snapshotHash,
    payloadJson: { linkId: created.id, expiresAt: expiresAt.toISOString() },
  });

  return NextResponse.json(
    {
      linkId: created.id,
      token: rawToken,
      url: `/sign/${rawToken}`,
      expiresAt: expiresAt.toISOString(),
    },
    { status: 201 }
  );
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: 'Database not configured' }, { status: 503 });
  }
  const scope = await resolveScope(request);
  if (!scope) return NextResponse.json({ error: 'Workspace not found' }, { status: 404 });
  if (scope instanceof NextResponse) return scope;

  const { id } = await context.params;
  const checkIn = await getScopedCheckIn(id, scope.yardId);
  if (!checkIn) return NextResponse.json({ error: 'Check-in not found' }, { status: 404 });

  const now = new Date();
  const db = getDb();
  await db
    .update(signLinks)
    .set({ revokedAt: now })
    .where(and(eq(signLinks.checkInId, checkIn.id), isNull(signLinks.revokedAt)));

  await db.insert(auditEvents).values({
    id: `aud-${randomUUID()}`,
    yardId: scope.yardId,
    checkInId: checkIn.id,
    actorUserId: scope.userId,
    actorType: 'staff',
    eventType: 'sign_link_revoked',
    snapshotHash: checkIn.snapshotHash,
    payloadJson: {},
  });

  return NextResponse.json({ ok: true });
}
