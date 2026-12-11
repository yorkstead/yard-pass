import { NextRequest, NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { getRuntimeConfig } from '@/config/runtime';
import { getDb, isDatabaseConfigured } from '@/db';
import { equipmentAssets, rentalContracts } from '@/db/schema';
import { mapContractRow } from '@/db/mappers';
import { verifySessionToken } from '@/lib/server-auth';
import { getRequestYard } from '@/lib/demo-session';

const CreateContractSchema = z.object({
  id: z.string().trim().min(1).max(64).optional(),
  contractNumber: z.string().trim().min(1).max(64).optional(),
  equipmentId: z.string().trim().min(1).max(64),
  customerName: z.string().trim().min(1).max(255),
  company: z.string().trim().min(1).max(255),
  phone: z.string().trim().max(64).default(''),
  email: z.string().trim().max(255).default(''),
  checkoutDate: z.string().trim().max(32).optional(),
  dueDate: z.string().trim().max(32).optional(),
  outgoingMeterHours: z.coerce.number().finite().min(0),
  maxContractHours: z.coerce.number().finite().min(0),
  outgoingFuelPercent: z.coerce.number().finite().min(0).max(100).default(100),
  outgoingNotes: z.string().trim().max(2000).default(''),
});

export async function POST(request: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: 'Database not configured' }, { status: 503 });
  }

  try {
    const rawBody: unknown = await request.json();
    const parsed = CreateContractSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Missing or invalid rental contract fields.' },
        { status: 400 }
      );
    }
    const body = parsed.data;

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
    if ((yard.pilotModeEnabled || !config.isDemoMode) && (!session || session.yardId !== yard.id)) {
      return NextResponse.json({ error: 'Yard staff authentication required.' }, { status: 401 });
    }

    const db = getDb();
    const [equipment] = await db
      .select({ id: equipmentAssets.id })
      .from(equipmentAssets)
      .where(and(eq(equipmentAssets.id, body.equipmentId), eq(equipmentAssets.yardId, yard.id)))
      .limit(1);

    if (!equipment) {
      return NextResponse.json({ error: 'Equipment unit not found in this yard.' }, { status: 404 });
    }

    const id = body.id || `rc-${Date.now()}`;
    const contractNumber =
      body.contractNumber || `YP-2026-${Math.floor(10000 + Math.random() * 90000)}`;
    const checkoutDate = body.checkoutDate || new Date().toISOString().slice(0, 10);
    const dueDate = body.dueDate || checkoutDate;

    const [inserted] = await db
      .insert(rentalContracts)
      .values({
        id,
        yardId: yard.id,
        equipmentId: equipment.id,
        contractNumber,
        customerName: body.customerName,
        company: body.company,
        phone: body.phone,
        email: body.email,
        checkoutDate,
        dueDate,
        outgoingMeterHours: body.outgoingMeterHours.toFixed(1),
        maxContractHours: body.maxContractHours.toFixed(1),
        outgoingFuelPercent: Math.round(body.outgoingFuelPercent),
        outgoingNotes: body.outgoingNotes,
        status: 'at_gate_pending',
      })
      .returning();

    return NextResponse.json({ contract: mapContractRow(inserted) }, { status: 201 });
  } catch (error) {
    console.error('Failed to create rental contract:', error);
    return NextResponse.json({ error: 'Failed to create drop-off contract.' }, { status: 500 });
  }
}
