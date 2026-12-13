import { randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { getDb, isDatabaseConfigured } from '@/db';
import {
  auditEvents,
  equipmentAssets,
  rentalContracts,
  returnCheckIns,
  signLinks,
  yards,
} from '@/db/schema';
import { hashSignToken } from '@/lib/domain/tokens';
import { isSafeMediaUrl } from '@/lib/server-auth';

const DecisionSchema = z.object({
  decision: z.enum(['signed', 'disputed']),
  signedBy: z.string().trim().min(1).max(255),
  signatureDataUrl: z.string().optional().nullable(),
});

async function resolveCheckInByToken(rawToken: string) {
  const db = getDb();
  const tokenHash = hashSignToken(rawToken);
  const [link] = await db
    .select()
    .from(signLinks)
    .where(eq(signLinks.tokenHash, tokenHash))
    .limit(1);

  if (link) {
    if (link.revokedAt) return { status: 'revoked' as const };
    if (link.expiresAt.getTime() <= Date.now()) return { status: 'expired' as const };
    if (link.usedAt) return { status: 'used' as const, link };
    const [checkIn] = await db
      .select()
      .from(returnCheckIns)
      .where(eq(returnCheckIns.id, link.checkInId))
      .limit(1);
    if (!checkIn) return { status: 'not_found' as const };
    return { status: 'active' as const, checkIn, link };
  }

  // Fallback for existing demo access tokens
  const [demoCheckIn] = await db
    .select()
    .from(returnCheckIns)
    .where(eq(returnCheckIns.accessToken, rawToken))
    .limit(1);
  if (!demoCheckIn) return { status: 'not_found' as const };
  return { status: 'active' as const, checkIn: demoCheckIn, link: null };
}

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: 'Database not configured' }, { status: 503 });
  }
  const { token } = await context.params;
  const resolved = await resolveCheckInByToken(token);
  if (resolved.status !== 'active') {
    return NextResponse.json({ error: 'Sign link is invalid, expired, or already used.' }, { status: 404 });
  }

  const db = getDb();
  const { checkIn } = resolved;
  const [yard] = await db.select().from(yards).where(eq(yards.id, checkIn.yardId)).limit(1);
  const [contract] = await db
    .select()
    .from(rentalContracts)
    .where(eq(rentalContracts.id, checkIn.contractId))
    .limit(1);
  const [equipment] = await db
    .select()
    .from(equipmentAssets)
    .where(eq(equipmentAssets.id, checkIn.equipmentId))
    .limit(1);

  return NextResponse.json({
    checkIn: {
      id: checkIn.id,
      status: checkIn.status,
      isLocked: checkIn.isLocked,
      returnMeterHours: Number(checkIn.returnMeterHours),
      returnFuelPercent: Number(checkIn.returnFuelPercent),
      fuelCents: checkIn.fuelCents,
      hourCents: checkIn.hourCents,
      damageCents: checkIn.damageCents,
      totalCents: checkIn.totalCents,
      damageNotes: checkIn.damageNotes,
      snapshotHash: checkIn.snapshotHash,
      photos: checkIn.photosJson,
      damageAnnotations: checkIn.damageAnnotationsJson,
    },
    yardName: yard?.name ?? 'Equipment Yard',
    disclaimer: yard?.returnDisclaimer ?? '',
    contractNumber: contract?.contractNumber ?? '',
    customerName: contract?.customerName ?? '',
    equipmentName: equipment?.name ?? '',
  });
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: 'Database not configured' }, { status: 503 });
  }
  const { token } = await context.params;
  const body: unknown = await request.json().catch(() => null);
  const parsed = DecisionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid decision payload.' }, { status: 400 });
  }

  const resolved = await resolveCheckInByToken(token);
  if (resolved.status !== 'active') {
    return NextResponse.json({ error: 'Sign link is invalid, expired, or already used.' }, { status: 404 });
  }
  if (resolved.checkIn.isLocked) {
    return NextResponse.json({ error: 'This check-in has already been decided and locked.' }, { status: 409 });
  }

  const safeSig =
    parsed.data.signatureDataUrl && isSafeMediaUrl(parsed.data.signatureDataUrl)
      ? parsed.data.signatureDataUrl
      : null;
  if (parsed.data.decision === 'signed' && !safeSig) {
    return NextResponse.json({ error: 'A signature is required to approve.' }, { status: 400 });
  }

  const now = new Date();
  const nowStamp = now.toISOString().replace('T', ' ').slice(0, 16);
  const db = getDb();

  await db.transaction(async (tx) => {
    if (resolved.link) {
      await tx
        .update(signLinks)
        .set({ usedAt: now, decision: parsed.data.decision })
        .where(eq(signLinks.id, resolved.link.id));
    }

    await tx
      .update(returnCheckIns)
      .set({
        status: parsed.data.decision === 'signed' ? 'reconciled' : 'disputed',
        isLocked: true,
        lockedAt: nowStamp,
        signedAt: nowStamp,
        signedBy: parsed.data.signedBy,
        customerSignature: safeSig,
      })
      .where(eq(returnCheckIns.id, resolved.checkIn.id));

    await tx.insert(auditEvents).values({
      id: `aud-${randomUUID()}`,
      yardId: resolved.checkIn.yardId,
      checkInId: resolved.checkIn.id,
      actorUserId: null,
      actorType: 'customer',
      eventType: parsed.data.decision === 'signed' ? 'customer_signed' : 'customer_disputed',
      snapshotHash: resolved.checkIn.snapshotHash,
      payloadJson: { signedBy: parsed.data.signedBy },
    });
  });

  return NextResponse.json({ ok: true, status: parsed.data.decision });
}
