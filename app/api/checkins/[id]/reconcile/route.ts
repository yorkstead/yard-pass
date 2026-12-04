import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { getDb, isDatabaseConfigured } from '@/src/db';
import { returnCheckIns, yards } from '@/src/db/schema';
import { mapCheckInRow } from '@/src/db/mappers';
import { verifySessionToken } from '@/lib/server-auth';

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: 'Database not configured' }, { status: 503 });
  }

  try {
    const { id } = await context.params;
    const body = await request.json();
    const erpReferenceNumber =
      typeof body.erpReferenceNumber === 'string' ? body.erpReferenceNumber.trim().slice(0, 128) : '';

    if (!erpReferenceNumber) {
      return NextResponse.json({ error: 'ERP invoice or contract reference is required.' }, { status: 400 });
    }

    const db = getDb();
    const [existing] = await db
      .select()
      .from(returnCheckIns)
      .where(eq(returnCheckIns.id, id))
      .limit(1);

    if (!existing) {
      return NextResponse.json({ error: 'Check-in record not found.' }, { status: 404 });
    }

    const [yard] = await db.select().from(yards).where(eq(yards.id, existing.yardId)).limit(1);
    const session = verifySessionToken(request.headers.get('authorization'));
    if (
      yard?.pilotModeEnabled &&
      (session?.role !== 'counter_manager' || session.yardId !== existing.yardId)
    ) {
      return NextResponse.json({ error: 'Counter manager authorization required.' }, { status: 403 });
    }

    const reconciledBy =
      session?.userName ||
      (typeof body.reconciledBy === 'string' ? body.reconciledBy.trim().slice(0, 255) : 'Counter Staff');
    const reconciledInErpAt = new Date().toISOString().replace('T', ' ').slice(0, 16);

    const [updated] = await db
      .update(returnCheckIns)
      .set({
        reconciledInErp: true,
        erpReferenceNumber,
        reconciledBy,
        reconciledInErpAt,
      })
      .where(eq(returnCheckIns.id, id))
      .returning();

    return NextResponse.json({ checkIn: mapCheckInRow(updated) });
  } catch (error) {
    console.error('ERP reconciliation update failed:', error);
    return NextResponse.json({ error: 'Failed to post ERP reconciliation.' }, { status: 500 });
  }
}
