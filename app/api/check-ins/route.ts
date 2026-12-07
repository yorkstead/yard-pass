import { NextResponse } from 'next/server';
import { NotAuthenticatedError, requireSession } from '@/lib/auth/guards';
import { contractSnapshot, getContract, setContractStatus } from '@/lib/db/repo/contracts';
import { getLatestCheckInForContract, listPhotos, saveCheckIn, type DamageInput } from '@/lib/db/repo/check-ins';
import { InvalidReadingError } from '@/lib/domain/fees';
import type { ApprovalMethod, DamageSeverity, ViewAngle } from '@/lib/domain/types';

const VIEW_ANGLES: ViewAngle[] = ['front', 'cab', 'tracks', 'rear'];
const SEVERITIES: DamageSeverity[] = ['minor_wear', 'repair_needed', 'safety_critical'];

function parseDamageItems(value: unknown): DamageInput[] {
  if (!Array.isArray(value)) return [];

  return value.flatMap((raw) => {
    const item = raw as Record<string, unknown>;
    const viewAngle = String(item.viewAngle ?? '') as ViewAngle;
    const severity = String(item.severity ?? '') as DamageSeverity;
    const title = String(item.title ?? '').trim();

    if (!VIEW_ANGLES.includes(viewAngle)) return [];
    if (!SEVERITIES.includes(severity)) return [];
    if (!title) return [];

    return [
      {
        photoId: item.photoId ? String(item.photoId) : null,
        viewAngle,
        xPercent: Number(item.xPercent ?? 0),
        yPercent: Number(item.yPercent ?? 0),
        severity,
        title,
        notes: String(item.notes ?? ''),
        estimatedCostCents: Math.max(0, Math.round(Number(item.estimatedCostCents ?? 0))),
      },
    ];
  });
}

/**
 * Save a return. The client sends readings; the server calculates every cent.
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

    const approvalMethod: ApprovalMethod =
      body.approvalMethod === 'tech_on_glass' ? 'tech_on_glass' : 'customer_phone_link';

    // A return needs all four angles captured for it. The client cannot skip
    // this by posting the readings directly.
    const draft = await getLatestCheckInForContract(session.tenantId, contractId);
    const photos = draft ? await listPhotos(session.tenantId, draft.id) : [];
    const angles = new Set(photos.map((photo) => photo.view_angle));
    if (angles.size < 4) {
      return NextResponse.json(
        { error: 'All four walkaround angles must be captured before this return can be sent.' },
        { status: 400 }
      );
    }

    const checkIn = await saveCheckIn(
      session.tenantId,
      session.userId,
      session.displayName,
      {
        contractId,
        returnMeterHours:
          body.returnMeterHours === null || body.returnMeterHours === undefined
            ? null
            : Number(body.returnMeterHours),
        returnFuelPercent:
          body.returnFuelPercent === null || body.returnFuelPercent === undefined
            ? null
            : Number(body.returnFuelPercent),
        damageNotes: String(body.damageNotes ?? ''),
        approvalMethod,
        damageItems: parseDamageItems(body.damageItems),
      },
      contract
    );

    // A correction to an already signed return is stored as a linked revision.
    // The signed contract stays closed until the correction itself is decided.
    const current = await getContract(session.tenantId, contractId);
    if (current?.status !== 'signed_and_closed' && current?.status !== 'disputed') {
      await setContractStatus(session.tenantId, contractId, 'at_gate_pending');
    }

    return NextResponse.json({
      id: checkIn.id,
      calculatedFuelCents: checkIn.calculated_fuel_cents,
      calculatedHourCents: checkIn.calculated_hour_cents,
      calculatedDamageCents: checkIn.calculated_damage_cents,
      calculatedTotalCents: checkIn.calculated_total_cents,
    });
  } catch (error) {
    if (error instanceof NotAuthenticatedError) {
      return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
    }
    if (error instanceof InvalidReadingError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    const message = error instanceof Error ? error.message : 'Could not save the return.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
