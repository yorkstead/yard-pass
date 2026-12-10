import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { getRuntimeConfig } from '@/config/runtime';
import { getDb, isDatabaseConfigured } from '@/db';
import { yards } from '@/db/schema';
import { mapYardRow } from '@/db/mappers';
import { verifySessionToken } from '@/lib/server-auth';
import { getRequestYard } from '@/lib/demo-session';

const UpdateYardSchema = z.object({
  name: z.string().trim().min(1).max(255).optional(),
  phone: z.string().trim().min(1).max(64).optional(),
  email: z.string().trim().email().max(255).optional(),
  address: z.string().trim().min(1).max(500).optional(),
  returnDisclaimer: z.string().trim().min(1).max(2000).optional(),
  dieselPricePerGallon: z.coerce.number().finite().min(0).max(100),
  unleadedPricePerGallon: z.coerce.number().finite().min(0).max(100),
  defaultOvertimeHourlyRate: z.coerce.number().finite().min(0).max(5000),
  techPin: z.string().trim().min(4).max(16).optional(),
  managerPin: z.string().trim().min(4).max(16).optional(),
  pilotModeEnabled: z.boolean().optional(),
});

export async function PUT(request: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: 'Database not configured' }, { status: 503 });
  }

  try {
    const rawBody: unknown = await request.json();
    const parsed = UpdateYardSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid yard settings payload.' }, { status: 400 });
    }
    const body = parsed.data;

    const config = getRuntimeConfig();
    const existing = await getRequestYard(request);
    if (!existing) {
      const needsSession = config.isDemoMode && config.demoIsolation === 'per-visitor';
      return NextResponse.json(
        { error: needsSession ? 'Start a demo session first.' : 'Yard workspace not found.' },
        { status: needsSession ? 401 : 404 }
      );
    }

    const session = verifySessionToken(request.headers.get('authorization'));
    if (
      (existing.pilotModeEnabled || !config.isDemoMode) &&
      (session?.role !== 'counter_manager' || session.yardId !== existing.id)
    ) {
      return NextResponse.json(
        { error: 'Counter manager authorization required.' },
        { status: 403 }
      );
    }

    const techPin = !config.isDemoMode && body.techPin ? body.techPin : existing.techPin;
    const managerPin =
      !config.isDemoMode && body.managerPin ? body.managerPin : existing.managerPin;
    const pilotModeEnabled =
      !config.isDemoMode && typeof body.pilotModeEnabled === 'boolean'
        ? body.pilotModeEnabled
        : existing.pilotModeEnabled;

    const db = getDb();
    const [updated] = await db
      .update(yards)
      .set({
        name: body.name ?? existing.name,
        phone: body.phone ?? existing.phone,
        email: body.email ?? existing.email,
        address: body.address ?? existing.address,
        dieselPricePerGallon: body.dieselPricePerGallon.toFixed(2),
        unleadedPricePerGallon: body.unleadedPricePerGallon.toFixed(2),
        defaultOvertimeHourlyRate: body.defaultOvertimeHourlyRate.toFixed(2),
        returnDisclaimer: body.returnDisclaimer ?? existing.returnDisclaimer,
        techPin,
        managerPin,
        pilotModeEnabled,
      })
      .where(eq(yards.id, existing.id))
      .returning();

    return NextResponse.json({ yardProfile: mapYardRow(updated, config.isDemoMode) });
  } catch (error) {
    console.error('Failed to update yard profile:', error);
    return NextResponse.json({ error: 'Failed to save yard settings.' }, { status: 500 });
  }
}
