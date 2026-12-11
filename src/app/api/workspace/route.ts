import { NextRequest, NextResponse } from 'next/server';
import { desc, eq } from 'drizzle-orm';
import { getRuntimeConfig } from '@/config/runtime';
import { getDb, isDatabaseConfigured } from '@/db';
import { equipmentAssets, rentalContracts, returnCheckIns } from '@/db/schema';
import { mapCheckInRow, mapContractRow, mapEquipmentRow, mapYardRow } from '@/db/mappers';
import { getRequestYard } from '@/lib/demo-session';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { configured: false, error: 'Database not configured' },
      { status: 503 }
    );
  }

  try {
    const config = getRuntimeConfig();
    const yardRow = await getRequestYard(request);
    if (!yardRow) {
      const needsSession = config.isDemoMode && config.demoIsolation === 'per-visitor';
      return NextResponse.json(
        needsSession
          ? { configured: false, error: 'Start a demo session first by calling POST /api/demo/session.' }
          : { configured: false, error: 'Yard workspace not found.' },
        { status: needsSession ? 401 : 404 }
      );
    }

    const db = getDb();
    const includePins = config.isDemoMode;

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
    console.error('Failed to load workspace:', error);
    return NextResponse.json(
      { error: 'Failed to load yard workspace.' },
      { status: 500 }
    );
  }
}
