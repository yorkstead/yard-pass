import { NextRequest, NextResponse } from 'next/server';
import { desc, eq } from 'drizzle-orm';
import { getDb, isDatabaseConfigured } from '@/src/db';
import { equipmentAssets, rentalContracts, returnCheckIns } from '@/src/db/schema';
import { ensureDefaultYardSeeded } from '@/src/db/seed';
import { mapCheckInRow, mapContractRow, mapEquipmentRow, mapYardRow } from '@/src/db/mappers';
import { verifySessionToken } from '@/lib/server-auth';
import { DEFAULT_YARD_PROFILE } from '@/lib/yard-store';

export async function GET(request: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { configured: false, error: 'Database not configured' },
      { status: 503 }
    );
  }

  try {
    const requestedYardId = request.nextUrl.searchParams.get('yardId')?.trim() || DEFAULT_YARD_PROFILE.id;
    const yardRow = await ensureDefaultYardSeeded(requestedYardId);
    const db = getDb();

    const session = verifySessionToken(request.headers.get('authorization'));
    const includePins = !yardRow.pilotModeEnabled || session?.role === 'counter_manager';

    const [eqRows, contractRows, checkInRows] = await Promise.all([
      db.select().from(equipmentAssets).where(eq(equipmentAssets.yardId, yardRow.id)),
      db
        .select()
        .from(rentalContracts)
        .where(eq(rentalContracts.yardId, yardRow.id))
        .orderBy(desc(rentalContracts.createdAt)),
      db
        .select()
        .from(returnCheckIns)
        .where(eq(returnCheckIns.yardId, yardRow.id))
        .orderBy(desc(returnCheckIns.createdAt)),
    ]);

    return NextResponse.json({
      configured: true,
      yardProfile: mapYardRow(yardRow, includePins),
      equipmentList: eqRows.map(mapEquipmentRow),
      contracts: contractRows.map(mapContractRow),
      checkIns: checkInRows.map(mapCheckInRow),
    });
  } catch (error) {
    console.error('Failed to load workspace from Neon Postgres:', error);
    return NextResponse.json(
      { error: 'Failed to load yard workspace.' },
      { status: 500 }
    );
  }
}
