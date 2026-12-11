import { NextRequest, NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { getRuntimeConfig } from '@/config/runtime';
import { getDb, isDatabaseConfigured } from '@/db';
import { returnCheckIns } from '@/db/schema';
import { mapCheckInRow } from '@/db/mappers';
import { getRequestYard } from '@/lib/demo-session';
import { verifySessionToken } from '@/lib/server-auth';

const ReconcileSchema = z.object({
  erpReferenceNumber: z.string().trim().min(1).max(128),
  reconciledBy: z.string().trim().max(255).optional(),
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
    const parsed = ReconcileSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'ERP invoice or contract reference is required.' },
        { status: 400 }
      );
    }

    const config = getRuntimeConfig();
    const yard = await getRequestYard(request);
    if (!yard) {
      const needsSession = config.isDemoMode && config.demoIsolation === 'per-visitor';
      return NextResponse.json(
        { error: needsSession ? 'Start a demo session first.' : 'Yard workspace not found.' },
        { status: needsSession ? 401 : 404 }
      );
    }

    const session = verifySessionToken(request.headers.get('authorization'));
    if (
      (yard.pilotModeEnabled || !config.isDemoMode) &&
      (session?.role !== 'counter_manager' || session.yardId !== yard.id)
    ) {
      return NextResponse.json(
        { error: 'Counter manager authorization required.' },
        { status: 403 }
      );
    }

    const db = getDb();
    const [existing] = await db
      .select()
      .from(returnCheckIns)
      .where(and(eq(returnCheckIns.id, id), eq(returnCheckIns.yardId, yard.id)))
      .limit(1);

    if (!existing) {
      return NextResponse.json({ error: 'Check-in record not found.' }, { status: 404 });
    }

    const reconciledBy = session?.userName || parsed.data.reconciledBy || 'Counter Staff';
    const reconciledInErpAt = new Date().toISOString().replace('T', ' ').slice(0, 16);

    const [updated] = await db
      .update(returnCheckIns)
      .set({
        reconciledInErp: true,
        erpReferenceNumber: parsed.data.erpReferenceNumber,
        reconciledBy,
        reconciledInErpAt,
      })
      .where(and(eq(returnCheckIns.id, id), eq(returnCheckIns.yardId, yard.id)))
      .returning();

    return NextResponse.json({ checkIn: mapCheckInRow(updated) });
  } catch (error) {
    console.error('ERP reconciliation update failed:', error);
    return NextResponse.json({ error: 'Failed to post ERP reconciliation.' }, { status: 500 });
  }
}
