import { NextRequest, NextResponse } from 'next/server';
import { getRuntimeConfig } from '@/config/runtime';
import { isDatabaseConfigured } from '@/db';
import { getScopedCheckIn, listScopedCheckInPhotos } from '@/db/scoped';
import { requireStaffSession } from '@/lib/auth/guards';
import { getRequestYard } from '@/lib/demo-session';
import { toCents } from '@/lib/domain/money';
import { snapshotHash } from '@/lib/domain/snapshot';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: 'Database not configured' }, { status: 503 });
  }
  const config = getRuntimeConfig();
  let yardId: string | null = null;
  if (config.isDemoMode) {
    yardId = (await getRequestYard(request))?.id ?? null;
  } else {
    const auth = await requireStaffSession(request);
    if (!auth.ok) return auth.response;
    yardId = auth.session.yardId;
  }
  if (!yardId) return NextResponse.json({ error: 'Workspace not found' }, { status: 404 });

  const { id } = await context.params;
  const checkIn = await getScopedCheckIn(id, yardId);
  if (!checkIn) return NextResponse.json({ error: 'Check-in not found' }, { status: 404 });

  const photoRows = await listScopedCheckInPhotos(checkIn.id, yardId);
  const computedHash = snapshotHash({
    checkInId: checkIn.id,
    readings: {
      returnMeterHours: Number(checkIn.returnMeterHours),
      returnFuelPercent: Number(checkIn.returnFuelPercent),
    },
    money: {
      fuelCents: checkIn.fuelCents,
      hourCents: checkIn.hourCents,
      damageCents: checkIn.damageCents,
      totalCents: checkIn.totalCents,
    },
    damageItems: checkIn.damageAnnotationsJson.map((a) => ({
      viewAngle: a.viewAngle,
      xPercent: a.xPercent,
      yPercent: a.yPercent,
      severity: a.severity,
      title: a.title,
      estimatedCostCents: toCents(a.estimatedCost),
    })),
    photos: photoRows.map((p) => ({ viewAngle: p.viewAngle, sha256: p.sha256 })),
  });

  const storedHash = checkIn.snapshotHash;
  const verified = Boolean(storedHash && storedHash === computedHash);

  return NextResponse.json({
    verified,
    storedHash,
    computedHash,
    isLocked: checkIn.isLocked,
  });
}
