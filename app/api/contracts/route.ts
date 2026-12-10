import { NextRequest, NextResponse } from 'next/server';
import { getDb, isDatabaseConfigured } from '@/src/db';
import { rentalContracts } from '@/src/db/schema';
import { mapContractRow } from '@/src/db/mappers';
import { verifySessionToken } from '@/lib/server-auth';
import { getRequestYard } from '@/lib/demo-session';
import { getRuntimeMode } from '@/lib/runtime-mode';

export async function POST(request: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: 'Database not configured' }, { status: 503 });
  }

  try {
    const body = await request.json();
    const yard = await getRequestYard(request, body);
    if (!yard) {
      return NextResponse.json(
        { error: getRuntimeMode() === 'hosted_demo' ? 'Start a demo session first.' : 'Yard workspace not found.' },
        { status: getRuntimeMode() === 'hosted_demo' ? 401 : 404 }
      );
    }

    const session = verifySessionToken(request.headers.get('authorization'));
    if (yard.pilotModeEnabled && (!session || session.yardId !== yard.id)) {
      return NextResponse.json({ error: 'Yard staff authentication required.' }, { status: 401 });
    }

    const id = typeof body.id === 'string' && body.id.trim() ? body.id.trim().slice(0, 64) : `rc-${Date.now()}`;
    const contractNumber =
      typeof body.contractNumber === 'string' && body.contractNumber.trim()
        ? body.contractNumber.trim().slice(0, 64)
        : `YP-2026-${Math.floor(10000 + Math.random() * 90000)}`;
    const equipmentId = typeof body.equipmentId === 'string' ? body.equipmentId.trim() : '';
    const customerName = typeof body.customerName === 'string' ? body.customerName.trim().slice(0, 255) : '';
    const company = typeof body.company === 'string' ? body.company.trim().slice(0, 255) : '';
    const phone = typeof body.phone === 'string' ? body.phone.trim().slice(0, 64) : '';
    const email = typeof body.email === 'string' ? body.email.trim().slice(0, 255) : '';
    const checkoutDate =
      typeof body.checkoutDate === 'string' && body.checkoutDate.trim()
        ? body.checkoutDate.trim().slice(0, 32)
        : new Date().toISOString().slice(0, 10);
    const dueDate =
      typeof body.dueDate === 'string' && body.dueDate.trim()
        ? body.dueDate.trim().slice(0, 32)
        : checkoutDate;
    const outgoingMeterHours = Number(body.outgoingMeterHours);
    const maxContractHours = Number(body.maxContractHours);
    const outgoingFuelPercent = Math.min(100, Math.max(0, Math.round(Number(body.outgoingFuelPercent ?? 100))));
    const outgoingNotes = typeof body.outgoingNotes === 'string' ? body.outgoingNotes.trim().slice(0, 2000) : '';

    if (
      !equipmentId ||
      !customerName ||
      !company ||
      !Number.isFinite(outgoingMeterHours) ||
      !Number.isFinite(maxContractHours)
    ) {
      return NextResponse.json({ error: 'Missing required rental contract fields.' }, { status: 400 });
    }

    const db = getDb();
    const [inserted] = await db
      .insert(rentalContracts)
      .values({
        id,
        yardId: yard.id,
        equipmentId,
        contractNumber,
        customerName,
        company,
        phone,
        email,
        checkoutDate,
        dueDate,
        outgoingMeterHours: outgoingMeterHours.toFixed(1),
        maxContractHours: maxContractHours.toFixed(1),
        outgoingFuelPercent,
        outgoingNotes,
        status: 'at_gate_pending',
      })
      .returning();

    return NextResponse.json({ contract: mapContractRow(inserted) }, { status: 201 });
  } catch (error) {
    console.error('Failed to create rental contract:', error);
    return NextResponse.json({ error: 'Failed to create drop-off contract.' }, { status: 500 });
  }
}
