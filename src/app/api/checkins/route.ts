import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { getRuntimeConfig } from '@/config/runtime';
import { getDb, isDatabaseConfigured } from '@/db';
import { auditEvents, equipmentAssets, rentalContracts, returnCheckIns } from '@/db/schema';
import { mapCheckInRow } from '@/db/mappers';
import { readStaffSession } from '@/lib/auth/session';
import { getRequestYard } from '@/lib/demo-session';
import { calculateSettlement, InvalidReadingError } from '@/lib/domain/fees';
import { fromCents, toCents } from '@/lib/domain/money';
import { snapshotHash } from '@/lib/domain/snapshot';
import { computeServerAuditHash, isSafeMediaUrl, verifySessionToken } from '@/lib/server-auth';
import type { DamageAnnotation, InspectionPhoto } from '@/lib/types';

const PhotoSchema = z.object({
  viewAngle: z.enum(['front', 'cab', 'tracks', 'rear']),
  label: z.string().max(120).default(''),
  url: z.string().min(1),
  timestamp: z.string().max(32).default(''),
  hasDamage: z.boolean().default(false),
});

const DamageAnnotationSchema = z.object({
  id: z.string().max(64).optional(),
  xPercent: z.coerce.number().finite().min(0).max(100).default(0),
  yPercent: z.coerce.number().finite().min(0).max(100).default(0),
  viewAngle: z.enum(['front', 'cab', 'tracks', 'rear']),
  severity: z.enum(['minor_wear', 'repair_needed', 'safety_critical']),
  title: z.string().max(200).default(''),
  notes: z.string().max(1000).default(''),
  estimatedCost: z.coerce.number().finite().min(0).default(0),
});

const CreateCheckInSchema = z.object({
  contractId: z.string().trim().min(1).max(64),
  equipmentId: z.string().trim().min(1).max(64),
  techName: z.string().trim().max(255).optional(),
  returnMeterHours: z.coerce.number().finite().min(0),
  returnFuelPercent: z.coerce.number().finite().min(0).max(100),
  damageNotes: z.string().trim().max(4000).default(''),
  approvalMethod: z.enum(['tech_on_glass', 'customer_phone_link']).default('customer_phone_link'),
  customerSignature: z.string().optional().nullable(),
  signedBy: z.string().trim().max(255).optional().nullable(),
  photos: z.array(PhotoSchema).max(8).default([]),
  damageAnnotations: z.array(DamageAnnotationSchema).max(50).default([]),
  createRevision: z.boolean().optional(),
});

export async function POST(request: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: 'Database not configured' }, { status: 503 });
  }

  try {
    const rawBody: unknown = await request.json();
    const parsed = CreateCheckInSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid walkaround inspection data.' }, { status: 400 });
    }
    const body = parsed.data;

    const config = getRuntimeConfig();
    const yard = await getRequestYard(request);
    if (!yard) {
      const needsSession = config.isDemoMode && config.demoIsolation === 'per-visitor';
      return NextResponse.json(
        { error: needsSession ? 'Start a demo session first.' : 'Yard workspace not found.' },
        { status: needsSession ? 401 : 404 }
      );
    }

    const session = verifySessionToken(request.headers.get('authorization'));
    const staffSession = await readStaffSession(request).catch(() => null);
    if (
      (yard.pilotModeEnabled || !config.isDemoMode) &&
      (!staffSession || staffSession.yardId !== yard.id) &&
      (!session || session.yardId !== yard.id)
    ) {
      return NextResponse.json({ error: 'Yard staff authentication required.' }, { status: 401 });
    }

    const techName =
      body.techName && body.techName.length > 0
        ? body.techName
        : staffSession?.displayName || session?.userName || 'Yard Attendant';

    const customerSignature =
      body.customerSignature && isSafeMediaUrl(body.customerSignature)
        ? body.customerSignature
        : null;

    const db = getDb();

    const existingForContract = await db
      .select()
      .from(returnCheckIns)
      .where(and(eq(returnCheckIns.contractId, body.contractId), eq(returnCheckIns.yardId, yard.id)))
      .limit(1);

    if (existingForContract.length > 0 && existingForContract[0].isLocked && !body.createRevision) {
      return NextResponse.json(
        { error: 'This closeout record is permanently locked and cannot be edited.' },
        { status: 409 }
      );
    }

    const [contract] = await db
      .select()
      .from(rentalContracts)
      .where(and(eq(rentalContracts.id, body.contractId), eq(rentalContracts.yardId, yard.id)))
      .limit(1);

    const [equipment] = await db
      .select()
      .from(equipmentAssets)
      .where(and(eq(equipmentAssets.id, body.equipmentId), eq(equipmentAssets.yardId, yard.id)))
      .limit(1);

    if (!contract || !equipment) {
      return NextResponse.json({ error: 'Contract or equipment unit not found.' }, { status: 404 });
    }

    const fuelRate =
      equipment.fuelType === 'unleaded'
        ? Number(yard.unleadedPricePerGallon)
        : Number(yard.dieselPricePerGallon);
    const overtimeRate = Number(yard.defaultOvertimeHourlyRate);
    const tankCap = Number(equipment.fuelTankCapacityGallons);

    const safeAnnotations: DamageAnnotation[] = body.damageAnnotations.map((a) => ({
      id: a.id || `pin-${Date.now()}`,
      xPercent: a.xPercent,
      yPercent: a.yPercent,
      viewAngle: a.viewAngle,
      severity: a.severity,
      title: a.title,
      notes: a.notes,
      estimatedCost: a.estimatedCost,
    }));

    const damageCents = safeAnnotations.reduce((sum, item) => sum + toCents(item.estimatedCost), 0);
    const rateSnapshot = {
      fuelTankCapacityGallons: tankCap,
      fuelPriceCentsPerGallon: toCents(fuelRate),
      hourRateCentsPerHour: toCents(overtimeRate),
      checkoutFuelPercent: contract.outgoingFuelPercent,
      maxContractHours: Number(contract.maxContractHours),
    };

    let settlement;
    try {
      settlement = calculateSettlement(
        rateSnapshot,
        {
          checkoutMeterHours: Number(contract.outgoingMeterHours),
          returnMeterHours: body.returnMeterHours,
          returnFuelPercent: body.returnFuelPercent,
        },
        damageCents
      );
    } catch (err) {
      if (err instanceof InvalidReadingError) {
        return NextResponse.json({ error: err.message }, { status: 400 });
      }
      throw err;
    }

    const fuelDeficitGallons = settlement.fuelDeficitGallons;
    const fuelCost = fromCents(settlement.fuelCents);
    const hourOverage = settlement.hourOverage;
    const hourCost = fromCents(settlement.hourCents);
    const damageTotalCost = fromCents(settlement.damageCents);

    const safePhotos: InspectionPhoto[] = body.photos
      .filter((p) => isSafeMediaUrl(p.url))
      .map((p) => ({
        viewAngle: p.viewAngle,
        label: p.label,
        url: p.url,
        timestamp: p.timestamp,
        hasDamage: p.hasDamage,
      }));

    const nowStamp = new Date().toISOString().replace('T', ' ').slice(0, 16);
    const isSignedOnGlass = body.approvalMethod === 'tech_on_glass' && Boolean(customerSignature);
    const latestExisting = existingForContract[0];
    const isRevision = Boolean(latestExisting?.isLocked && body.createRevision);
    const checkInId = isRevision
      ? `chk-${Date.now()}`
      : latestExisting?.id || `chk-${Date.now()}`;
    const accessToken = isRevision
      ? `yp_tok_${crypto.randomBytes(12).toString('hex')}`
      : latestExisting?.accessToken || `yp_tok_${crypto.randomBytes(12).toString('hex')}`;

    const computedSnapshotHash = snapshotHash({
      checkInId,
      readings: {
        returnMeterHours: body.returnMeterHours,
        returnFuelPercent: body.returnFuelPercent,
      },
      money: {
        fuelCents: settlement.fuelCents,
        hourCents: settlement.hourCents,
        damageCents: settlement.damageCents,
        totalCents: settlement.totalCents,
      },
      damageItems: safeAnnotations.map((a) => ({
        viewAngle: a.viewAngle,
        xPercent: a.xPercent,
        yPercent: a.yPercent,
        severity: a.severity,
        title: a.title,
        estimatedCostCents: toCents(a.estimatedCost),
      })),
      photos: [],
    });

    const auditHash = isSignedOnGlass
      ? computeServerAuditHash({
          id: checkInId,
          contractId: contract.id,
          equipmentId: equipment.id,
          returnMeterHours: body.returnMeterHours,
          returnFuelPercent: body.returnFuelPercent,
          calculatedFuelCost: fuelCost,
          calculatedHourCost: hourCost,
          damageTotalCost,
          signedBy: body.signedBy || contract.customerName,
          signedAt: nowStamp,
        })
      : null;

    const recordValues = {
      id: checkInId,
      yardId: yard.id,
      contractId: contract.id,
      equipmentId: equipment.id,
      timestamp: nowStamp,
      techName,
      returnMeterHours: body.returnMeterHours.toFixed(1),
      returnFuelPercent: body.returnFuelPercent.toFixed(1),
      calculatedFuelDeficitGallons: fuelDeficitGallons.toFixed(2),
      calculatedFuelCost: fuelCost.toFixed(2),
      calculatedHourOverage: hourOverage.toFixed(1),
      calculatedHourCost: hourCost.toFixed(2),
      damageNotes: body.damageNotes,
      damageTotalCost: damageTotalCost.toFixed(2),
      photosJson: safePhotos,
      damageAnnotationsJson: safeAnnotations,
      customerSignature: isSignedOnGlass ? customerSignature : null,
      signedAt: isSignedOnGlass ? nowStamp : null,
      signedBy: body.signedBy || contract.customerName,
      approvalMethod: body.approvalMethod,
      status: isSignedOnGlass ? 'reconciled' : 'pending_signature',
      accessToken,
      isLocked: isSignedOnGlass,
      lockedAt: isSignedOnGlass ? nowStamp : null,
      auditHash,
      fuelCents: settlement.fuelCents,
      hourCents: settlement.hourCents,
      damageCents: settlement.damageCents,
      totalCents: settlement.totalCents,
      rateSnapshot,
      snapshotHash: computedSnapshotHash,
      revisionOfId: isRevision ? latestExisting.id : latestExisting?.revisionOfId ?? null,
      revisionNumber: isRevision ? (latestExisting.revisionNumber ?? 1) + 1 : latestExisting?.revisionNumber ?? 1,
    };

    const [saved] =
      !isRevision && existingForContract.length > 0
        ? await db
            .update(returnCheckIns)
            .set(recordValues)
            .where(eq(returnCheckIns.id, checkInId))
            .returning()
        : await db.insert(returnCheckIns).values(recordValues).returning();

    await db.insert(auditEvents).values({
      id: `aud-${crypto.randomUUID()}`,
      yardId: yard.id,
      checkInId: saved.id,
      actorUserId: staffSession?.userId ?? null,
      actorType: 'staff',
      eventType: isSignedOnGlass ? 'checkin_signed_on_glass' : isRevision ? 'checkin_revision_created' : 'checkin_saved',
      snapshotHash: computedSnapshotHash,
      payloadJson: { totalCents: settlement.totalCents, revisionNumber: saved.revisionNumber },
    });

    await db
      .update(rentalContracts)
      .set({
        checkInId: saved.id,
        status: isSignedOnGlass ? 'signed_and_closed' : 'at_gate_pending',
        returnDate: isSignedOnGlass ? nowStamp : null,
      })
      .where(and(eq(rentalContracts.id, contract.id), eq(rentalContracts.yardId, yard.id)));

    return NextResponse.json({ checkIn: mapCheckInRow(saved) }, { status: 201 });
  } catch (error) {
    console.error('Failed to save return check-in:', error);
    return NextResponse.json({ error: 'Failed to save return walkaround.' }, { status: 500 });
  }
}
