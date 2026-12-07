import { NextResponse } from 'next/server';
import { NotAuthenticatedError, requireSession } from '@/lib/auth/guards';
import { createContract, listContracts } from '@/lib/db/repo/contracts';
import { getEquipment } from '@/lib/db/repo/equipment';

export async function GET() {
  try {
    const session = await requireSession();
    return NextResponse.json({ contracts: await listContracts(session.tenantId) });
  } catch (error) {
    if (error instanceof NotAuthenticatedError) {
      return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
    }
    throw error;
  }
}

export async function POST(request: Request) {
  try {
    const session = await requireSession();
    const body = await request.json();

    const equipment = await getEquipment(session.tenantId, body.equipmentId);
    if (!equipment) {
      return NextResponse.json({ error: 'That machine is not in this yard.' }, { status: 400 });
    }

    const contractId = await createContract(session.tenantId, session.userId, {
      contractNumber: String(body.contractNumber ?? '').trim(),
      customerName: String(body.customerName ?? '').trim(),
      company: String(body.company ?? '').trim(),
      phone: String(body.phone ?? '').trim(),
      email: String(body.email ?? '').trim(),
      equipmentId: equipment.id,
      checkoutDate: String(body.checkoutDate ?? new Date().toISOString().slice(0, 10)),
      dueDate: String(body.dueDate ?? new Date().toISOString().slice(0, 10)),
      outgoingMeterHours: Number(body.outgoingMeterHours ?? 0),
      maxContractHours: Number(body.maxContractHours ?? 8),
      outgoingFuelPercent: Number(body.outgoingFuelPercent ?? 100),
      outgoingNotes: String(body.outgoingNotes ?? ''),
      status: 'at_gate_pending',
    });

    return NextResponse.json({ id: contractId }, { status: 201 });
  } catch (error) {
    if (error instanceof NotAuthenticatedError) {
      return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
    }
    const message = error instanceof Error ? error.message : 'Could not save the contract.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
