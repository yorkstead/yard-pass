import { NextRequest, NextResponse } from 'next/server';
import { desc, eq } from 'drizzle-orm';
import { getDb, isDatabaseConfigured } from '@/src/db';
import { equipmentAssets, rentalContracts, returnCheckIns } from '@/src/db/schema';
import { mapCheckInRow, mapContractRow, mapEquipmentRow, mapYardRow } from '@/src/db/mappers';
import { verifySessionToken } from '@/lib/server-auth';
import { getRequestYard } from '@/lib/demo-session';
import { getRuntimeMode } from '@/lib/runtime-mode';

export async function GET(request: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { configured: false, error: 'Database not configured' },
      { status: 503 }
    );
  }

  try {
    const yardRow = await getRequestYard(request);
    if (!yardRow) {
      return NextResponse.json(
        getRuntimeMode() === 'hosted_demo'
          ? { configured: false, error: 'Start a demo session first by calling POST /api/demo/session.' }
          : { configured: false, error: 'Yard workspace not found.' },
        { status: getRuntimeMode() === 'hosted_demo' ? 401 : 404 }
      );
    }
    const db = getDb();

    const session = verifySessionToken(request.headers.get('authorization'));
    const mode = getRuntimeMode();
    const includePins =
      mode === 'hosted_demo' ||
      (mode !== 'client_production' &&
        (!yardRow.pilotModeEnabled || session?.role === 'counter_manager'));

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
