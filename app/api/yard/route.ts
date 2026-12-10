import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { getDb, isDatabaseConfigured } from '@/src/db';
import { yards } from '@/src/db/schema';
import { mapYardRow } from '@/src/db/mappers';
import { verifySessionToken } from '@/lib/server-auth';
import { getRequestYard } from '@/lib/demo-session';
import { getRuntimeMode } from '@/lib/runtime-mode';

export async function PUT(request: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: 'Database not configured' }, { status: 503 });
  }

  try {
    const body = await request.json();
    const existing = await getRequestYard(request, body);
    if (!existing) {
      return NextResponse.json(
        { error: getRuntimeMode() === 'hosted_demo' ? 'Start a demo session first.' : 'Yard workspace not found.' },
        { status: getRuntimeMode() === 'hosted_demo' ? 401 : 404 }
      );
    }

    // Enforce manager session and yard tenant isolation when pilot mode is already active
    const session = verifySessionToken(request.headers.get('authorization'));
    if (
      existing.pilotModeEnabled &&
      (session?.role !== 'counter_manager' || session.yardId !== existing.id)
    ) {
      return NextResponse.json({ error: 'Counter manager authorization required.' }, { status: 403 });
    }

    const name = typeof body.name === 'string' ? body.name.trim().slice(0, 255) : existing.name;
    const phone = typeof body.phone === 'string' ? body.phone.trim().slice(0, 64) : existing.phone;
    const email = typeof body.email === 'string' ? body.email.trim().slice(0, 255) : existing.email;
    const address = typeof body.address === 'string' ? body.address.trim().slice(0, 500) : existing.address;
    const returnDisclaimer =
      typeof body.returnDisclaimer === 'string' && body.returnDisclaimer.trim()
        ? body.returnDisclaimer.trim().slice(0, 2000)
        : existing.returnDisclaimer;

    const dieselPrice = Number(body.dieselPricePerGallon);
    const unleadedPrice = Number(body.unleadedPricePerGallon);
    const overtimeRate = Number(body.defaultOvertimeHourlyRate);

    if (
      !Number.isFinite(dieselPrice) ||
      dieselPrice < 0 ||
      !Number.isFinite(unleadedPrice) ||
      unleadedPrice < 0 ||
      !Number.isFinite(overtimeRate) ||
      overtimeRate < 0
    ) {
      return NextResponse.json({ error: 'Invalid rate values.' }, { status: 400 });
    }

    const isHostedDemo = getRuntimeMode() === 'hosted_demo';
    const techPin =
      !isHostedDemo && typeof body.techPin === 'string' && body.techPin.trim().length >= 4
        ? body.techPin.trim().slice(0, 16)
        : existing.techPin;
    const managerPin =
      !isHostedDemo && typeof body.managerPin === 'string' && body.managerPin.trim().length >= 4
        ? body.managerPin.trim().slice(0, 16)
        : existing.managerPin;

    const pilotModeEnabled =
      !isHostedDemo && typeof body.pilotModeEnabled === 'boolean'
        ? body.pilotModeEnabled
        : existing.pilotModeEnabled;

    const db = getDb();
    const [updated] = await db
      .update(yards)
      .set({
        name,
        phone,
        email,
        address,
        dieselPricePerGallon: dieselPrice.toFixed(2),
        unleadedPricePerGallon: unleadedPrice.toFixed(2),
        defaultOvertimeHourlyRate: overtimeRate.toFixed(2),
        returnDisclaimer,
        techPin,
        managerPin,
        pilotModeEnabled,
      })
      .where(eq(yards.id, existing.id))
      .returning();

    return NextResponse.json({ yardProfile: mapYardRow(updated, getRuntimeMode() !== 'client_production') });
  } catch (error) {
    console.error('Failed to update yard profile:', error);
    return NextResponse.json({ error: 'Failed to save yard settings.' }, { status: 500 });
  }
}
