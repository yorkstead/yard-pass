import { NextRequest, NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { getDb, isDatabaseConfigured } from '@/db';
import { rentalContracts, returnCheckIns } from '@/db/schema';
import { mapCheckInRow } from '@/db/mappers';
import { computeServerAuditHash, isSafeMediaUrl, timingSafePinEqual } from '@/lib/server-auth';

const SignCheckInSchema = z.object({
  accessToken: z.string().trim().min(1).max(128),
  signeeName: z.string().trim().min(1).max(255),
  signatureDataUrl: z.string().min(1),
});

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: 'Database not configured' }, { status: 503 });
  }

  try {
    const { id } = await context.params;
    const rawBody: unknown = await request.json();
    const parsed = SignCheckInSchema.safeParse(rawBody);

    if (!parsed.success || !isSafeMediaUrl(parsed.data.signatureDataUrl)) {
      return NextResponse.json(
        { error: 'Valid access token, printed name, and signature are required.' },
        { status: 400 }
      );
    }

    const { accessToken, signeeName, signatureDataUrl } = parsed.data;

    const db = getDb();
    const [existing] = await db
      .select()
      .from(returnCheckIns)
      .where(eq(returnCheckIns.id, id))
      .limit(1);

    if (!existing) {
      return NextResponse.json({ error: 'Check-in record not found.' }, { status: 404 });
    }

    if (!timingSafePinEqual(accessToken, existing.accessToken)) {
      return NextResponse.json({ error: 'Invalid sign-off verification token.' }, { status: 403 });
    }

    if (existing.isLocked) {
      return NextResponse.json(
        { error: 'This closeout record is already signed and permanently locked.' },
        { status: 409 }
      );
    }

    const signedAt = new Date().toISOString().replace('T', ' ').slice(0, 16);
    const auditHash = computeServerAuditHash({
      id: existing.id,
      contractId: existing.contractId,
      equipmentId: existing.equipmentId,
      returnMeterHours: Number(existing.returnMeterHours),
      returnFuelPercent: Number(existing.returnFuelPercent),
      calculatedFuelCost: Number(existing.calculatedFuelCost),
      calculatedHourCost: Number(existing.calculatedHourCost),
      damageTotalCost: Number(existing.damageTotalCost),
      signedBy: signeeName,
      signedAt,
    });

    const [locked] = await db
      .update(returnCheckIns)
      .set({
        customerSignature: signatureDataUrl,
        signedBy: signeeName,
        signedAt,
        status: 'reconciled',
        isLocked: true,
        lockedAt: signedAt,
        auditHash,
      })
      .where(and(eq(returnCheckIns.id, id), eq(returnCheckIns.isLocked, false)))
      .returning();

    if (!locked) {
      return NextResponse.json({ error: 'Record was already locked.' }, { status: 409 });
    }

    await db
      .update(rentalContracts)
      .set({
        status: 'signed_and_closed',
        returnDate: signedAt,
      })
      .where(eq(rentalContracts.id, existing.contractId));

    return NextResponse.json({ checkIn: mapCheckInRow(locked) });
  } catch (error) {
    console.error('Customer zero-login sign-off failed:', error);
    return NextResponse.json({ error: 'Failed to record customer signature.' }, { status: 500 });
  }
}
