import { NextResponse } from 'next/server';
import { NotAuthenticatedError, requireSession } from '@/lib/auth/guards';
import { contractSnapshot } from '@/lib/db/repo/contracts';
import { getLatestCheckInForContract } from '@/lib/db/repo/check-ins';
import { queryOne } from '@/lib/db/client';

/**
 * Create the empty draft a return is built on, so photos can be attached
 * before the readings are known.
 */
export async function POST(request: Request) {
  try {
    const session = await requireSession();
    const body = await request.json();
    const contractId = String(body.contractId ?? '');

    const contract = await contractSnapshot(session.tenantId, contractId);
    if (!contract) {
      return NextResponse.json({ error: 'That contract is not in this yard.' }, { status: 404 });
    }

    const existing = await getLatestCheckInForContract(session.tenantId, contractId);
    if (existing && existing.status !== 'draft') {
      return NextResponse.json({ id: existing.id, status: existing.status });
    }
    if (existing) return NextResponse.json({ id: existing.id, status: existing.status });

    const row = await queryOne<{ id: string }>(
      `INSERT INTO check_ins (tenant_id, contract_id, status, technician_user_id, technician_name)
       VALUES ($1,$2,'draft',$3,$4) RETURNING id`,
      [session.tenantId, contractId, session.userId, session.displayName]
    );

    return NextResponse.json({ id: row?.id, status: 'draft' }, { status: 201 });
  } catch (error) {
    if (error instanceof NotAuthenticatedError) {
      return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
    }
    const message = error instanceof Error ? error.message : 'Could not start the return.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
