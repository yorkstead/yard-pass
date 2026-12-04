import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import crypto from 'crypto';
import { getDb, isDatabaseConfigured } from '@/src/db';
import { equipmentAssets, rentalContracts, returnCheckIns } from '@/src/db/schema';
import { ensureDefaultYardSeeded } from '@/src/db/seed';
import { mapCheckInRow } from '@/src/db/mappers';
import { computeServerAuditHash, isSafeMediaUrl, verifySessionToken } from '@/lib/server-auth';
import { DEFAULT_YARD_PROFILE } from '@/lib/yard-store';
import type { DamageAnnotation, InspectionPhoto } from '@/lib/types';

export async function POST(request: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: 'Database not configured' }, { status: 503 });
  }

  try {
    const body = await request.json();
    const yardId = typeof body.yardId === 'string' && body.yardId.trim() ? body.yardId.trim() : DEFAULT_YARD_PROFILE.id;
    const yard = await ensureDefaultYardSeeded(yardId);

    const session = verifySessionToken(request.headers.get('authorization'));
    if (yard.pilotModeEnabled && (!session || session.yardId !== yard.id)) {
      return NextResponse.json({ error: 'Yard staff authentication required.' }, { status: 401 });
    }

    const contractId = typeof body.contractId === 'string' ? body.contractId.trim() : '';
    const equipmentId = typeof body.equipmentId === 'string' ? body.equipmentId.trim() : '';
    const techName =
      typeof body.techName === 'string' && body.techName.trim()
        ? body.techName.trim().slice(0, 255)
        : session?.userName || 'Yard Attendant';

    const returnMeterHours = Number(body.returnMeterHours);
    const returnFuelPercent = Number(body.returnFuelPercent);
    const damageNotes = typeof body.damageNotes === 'string' ? body.damageNotes.trim().slice(0, 4000) : '';
    const approvalMethod = body.approvalMethod === 'tech_on_glass' ? 'tech_on_glass' : 'customer_phone_link';
    const customerSignature =
      typeof body.customerSignature === 'string' && isSafeMediaUrl(body.customerSignature)
        ? body.customerSignature
        : null;
    const signedBy = typeof body.signedBy === 'string' ? body.signedBy.trim().slice(0, 255) : null;

    if (
      !contractId ||
      !equipmentId ||
      !Number.isFinite(returnMeterHours) ||
      !Number.isFinite(returnFuelPercent) ||
      returnFuelPercent < 0 ||
      returnFuelPercent > 100
    ) {
      return NextResponse.json({ error: 'Invalid walkaround inspection data.' }, { status: 400 });
    }

    const db = getDb();

    // Check immutability: block edits to already-locked check-ins for this contract
    const existingForContract = await db
      .select()
      .from(returnCheckIns)
      .where(eq(returnCheckIns.contractId, contractId))
      .limit(1);

    if (existingForContract.length > 0 && existingForContract[0].isLocked) {
      return NextResponse.json(
        { error: 'This closeout record is permanently locked and cannot be edited.' },
        { status: 409 }
      );
    }

    const [contract] = await db
      .select()
      .from(rentalContracts)
      .where(eq(rentalContracts.id, contractId))
      .limit(1);
    const [equipment] = await db
      .select()
      .from(equipmentAssets)
      .where(eq(equipmentAssets.id, equipmentId))
      .limit(1);

    if (!contract || !equipment || contract.yardId !== yard.id || equipment.yardId !== yard.id) {
      return NextResponse.json({ error: 'Contract or equipment unit not found.' }, { status: 404 });
    }

    // Recompute authoritative deltas server-side using the yard's configured rates
    const fuelRate =
      equipment.fuelType === 'unleaded'
        ? Number(yard.unleadedPricePerGallon)
        : Number(yard.dieselPricePerGallon);
    const overtimeRate = Number(yard.defaultOvertimeHourlyRate);
    const tankCap = Number(equipment.fuelTankCapacityGallons);

    const fuelDeficitGallons = Number((tankCap * Math.max(0, (100 - returnFuelPercent) / 100)).toFixed(2));
    const fuelCost = Number((fuelDeficitGallons * fuelRate).toFixed(2));

    const hoursUsed = Math.max(0, returnMeterHours - Number(contract.outgoingMeterHours));
    const hourOverage = Number(Math.max(0, hoursUsed - Number(contract.maxContractHours)).toFixed(1));
    const hourCost = Number((hourOverage * overtimeRate).toFixed(2));

    const rawPhotos = Array.isArray(body.photos) ? body.photos : [];
    const safePhotos: InspectionPhoto[] = rawPhotos
      .filter((p: unknown): p is InspectionPhoto => Boolean(p && typeof p === 'object' && isSafeMediaUrl((p as InspectionPhoto).url)))
      .slice(0, 8)
      .map((p: InspectionPhoto) => ({
        viewAngle: p.viewAngle,
        label: String(p.label || '').slice(0, 120),
        url: p.url,
        timestamp: String(p.timestamp || '').slice(0, 32),
        hasDamage: Boolean(p.hasDamage),
      }));

    const rawAnnotations = Array.isArray(body.damageAnnotations) ? body.damageAnnotations : [];
    const safeAnnotations: DamageAnnotation[] = rawAnnotations
      .filter((a: unknown): a is DamageAnnotation => Boolean(a && typeof a === 'object'))
      .slice(0, 50)
      .map((a: DamageAnnotation) => ({
        id: String(a.id || `pin-${Date.now()}`).slice(0, 64),
        xPercent: Math.min(100, Math.max(0, Number(a.xPercent) || 0)),
        yPercent: Math.min(100, Math.max(0, Number(a.yPercent) || 0)),
        viewAngle: a.viewAngle,
        severity: a.severity,
        title: String(a.title || '').slice(0, 200),
        notes: String(a.notes || '').slice(0, 1000),
        estimatedCost: Math.max(0, Number(a.estimatedCost) || 0),
      }));

    const damageTotalCost = Number(
      safeAnnotations.reduce((sum, item) => sum + item.estimatedCost, 0).toFixed(2)
    );

    const nowStamp = new Date().toISOString().replace('T', ' ').slice(0, 16);
    const isSignedOnGlass = approvalMethod === 'tech_on_glass' && Boolean(customerSignature);
    const checkInId = existingForContract[0]?.id || `chk-${Date.now()}`;
    const accessToken =
      existingForContract[0]?.accessToken || `yp_tok_${crypto.randomBytes(12).toString('hex')}`;

    const auditHash = isSignedOnGlass
      ? computeServerAuditHash({
          id: checkInId,
          contractId,
          equipmentId,
          returnMeterHours,
          returnFuelPercent,
          calculatedFuelCost: fuelCost,
          calculatedHourCost: hourCost,
          damageTotalCost,
          signedBy: signedBy || contract.customerName,
          signedAt: nowStamp,
        })
      : null;

    const recordValues = {
      id: checkInId,
      yardId: yard.id,
      contractId,
      equipmentId,
      timestamp: nowStamp,
      techName,
      returnMeterHours: returnMeterHours.toFixed(1),
      returnFuelPercent: returnFuelPercent.toFixed(1),
      calculatedFuelDeficitGallons: fuelDeficitGallons.toFixed(2),
      calculatedFuelCost: fuelCost.toFixed(2),
      calculatedHourOverage: hourOverage.toFixed(1),
      calculatedHourCost: hourCost.toFixed(2),
      damageNotes,
      damageTotalCost: damageTotalCost.toFixed(2),
      photosJson: safePhotos,
      damageAnnotationsJson: safeAnnotations,
      customerSignature: isSignedOnGlass ? customerSignature : null,
      signedAt: isSignedOnGlass ? nowStamp : null,
      signedBy: signedBy || contract.customerName,
      approvalMethod,
      status: isSignedOnGlass ? 'reconciled' : 'pending_signature',
      accessToken,
      isLocked: isSignedOnGlass,
      lockedAt: isSignedOnGlass ? nowStamp : null,
      auditHash,
    };

    const [saved] =
      existingForContract.length > 0
        ? await db
            .update(returnCheckIns)
            .set(recordValues)
            .where(eq(returnCheckIns.id, checkInId))
            .returning()
        : await db.insert(returnCheckIns).values(recordValues).returning();

    await db
      .update(rentalContracts)
      .set({
        checkInId: saved.id,
        status: isSignedOnGlass ? 'signed_and_closed' : 'at_gate_pending',
        returnDate: isSignedOnGlass ? nowStamp : null,
      })
      .where(eq(rentalContracts.id, contractId));

    return NextResponse.json({ checkIn: mapCheckInRow(saved) }, { status: 201 });
  } catch (error) {
    console.error('Failed to save return check-in:', error);
    return NextResponse.json({ error: 'Failed to save return walkaround.' }, { status: 500 });
  }
}
