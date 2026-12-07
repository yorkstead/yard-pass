import 'server-only';

import { query, queryOne, withTransaction } from '@/lib/db/client';
import {
  calculateFuelDeficitGallons,
  calculateHourOverage,
  calculateSettlement,
  InvalidReadingError,
  type FeeRates,
} from '@/lib/domain/fees';
import { snapshotHash, type SnapshotInput } from '@/lib/domain/snapshot';
import type {
  ApprovalMethod,
  CheckInStatus,
  CheckInView,
  DamageSeverity,
  DamageView,
  PhotoView,
  ViewAngle,
} from '@/lib/domain/types';
import { getPhotoStorage } from '@/lib/storage';
import { PHOTO_URL_TTL_SECONDS } from '@/lib/storage/photo-storage';

export interface CheckInRow {
  id: string;
  tenant_id: string;
  contract_id: string;
  revision_of_id: string | null;
  revision_number: number;
  status: CheckInStatus;
  technician_user_id: string | null;
  technician_name: string;
  observed_at: Date;
  return_meter_hours: string | number | null;
  return_fuel_percent: string | number | null;
  rate_snapshot: Record<string, number | string> | null;
  calculated_fuel_cents: number;
  calculated_hour_cents: number;
  calculated_damage_cents: number;
  calculated_total_cents: number;
  damage_notes: string;
  approval_method: ApprovalMethod | null;
  signed_by: string | null;
  signed_at: Date | null;
  signature_path: string | null;
  decision_note: string | null;
  snapshot_hash: string | null;
  created_at: Date;
  updated_at: Date;
}

interface DamageRow {
  id: string;
  photo_id: string | null;
  view_angle: ViewAngle;
  x_percent: string | number;
  y_percent: string | number;
  severity: DamageSeverity;
  title: string;
  notes: string;
  estimated_cost_cents: number;
}

interface PhotoRow {
  id: string;
  view_angle: ViewAngle;
  label: string;
  storage_key: string;
  mime_type: string;
  byte_size: number;
  sha256: string;
  captured_at: Date;
}

export interface DamageInput {
  id?: string;
  photoId?: string | null;
  viewAngle: ViewAngle;
  xPercent: number;
  yPercent: number;
  severity: DamageSeverity;
  title: string;
  notes: string;
  estimatedCostCents: number;
}

export interface CheckInWriteInput {
  contractId: string;
  returnMeterHours: number | null;
  returnFuelPercent: number | null;
  damageNotes: string;
  approvalMethod: ApprovalMethod;
  damageItems: DamageInput[];
}

export async function getLatestCheckInForContract(
  tenantId: string,
  contractId: string
): Promise<CheckInRow | null> {
  return queryOne<CheckInRow>(
    `SELECT * FROM check_ins
      WHERE tenant_id = $1 AND contract_id = $2
      ORDER BY revision_number DESC
      LIMIT 1`,
    [tenantId, contractId]
  );
}

export async function getCheckIn(tenantId: string, checkInId: string): Promise<CheckInRow | null> {
  return queryOne<CheckInRow>('SELECT * FROM check_ins WHERE tenant_id = $1 AND id = $2', [
    tenantId,
    checkInId,
  ]);
}

export async function listDamageItems(tenantId: string, checkInId: string): Promise<DamageRow[]> {
  return query<DamageRow>(
    'SELECT * FROM damage_items WHERE tenant_id = $1 AND check_in_id = $2 ORDER BY created_at',
    [tenantId, checkInId]
  );
}

export async function listPhotos(tenantId: string, checkInId: string): Promise<PhotoRow[]> {
  return query<PhotoRow>(
    'SELECT * FROM photos WHERE tenant_id = $1 AND check_in_id = $2 ORDER BY created_at',
    [tenantId, checkInId]
  );
}

export async function getPhotoById(
  tenantId: string,
  photoId: string
): Promise<PhotoRow | null> {
  return queryOne<PhotoRow>('SELECT * FROM photos WHERE tenant_id = $1 AND id = $2', [
    tenantId,
    photoId,
  ]);
}

export function mapDamage(row: DamageRow): DamageView {
  return {
    id: row.id,
    photoId: row.photo_id,
    viewAngle: row.view_angle,
    xPercent: Number(row.x_percent),
    yPercent: Number(row.y_percent),
    severity: row.severity,
    title: row.title,
    notes: row.notes,
    estimatedCostCents: row.estimated_cost_cents,
  };
}

export async function mapCheckInView(checkIn: CheckInRow): Promise<CheckInView> {
  const damages = (await listDamageItems(checkIn.tenant_id, checkIn.id)).map(mapDamage);
  const photos = await mapPhotos(checkIn.tenant_id, checkIn.id);
  const snapshot = (checkIn.rate_snapshot ?? {}) as Record<string, number>;

  return {
    id: checkIn.id,
    contractId: checkIn.contract_id,
    revisionNumber: checkIn.revision_number,
    status: checkIn.status,
    technicianName: checkIn.technician_name,
    observedAt: checkIn.observed_at.toISOString(),
    returnMeterHours:
      checkIn.return_meter_hours === null ? null : Number(checkIn.return_meter_hours),
    returnFuelPercent:
      checkIn.return_fuel_percent === null ? null : Number(checkIn.return_fuel_percent),
    calculatedFuelCents: checkIn.calculated_fuel_cents,
    calculatedHourCents: checkIn.calculated_hour_cents,
    calculatedDamageCents: checkIn.calculated_damage_cents,
    calculatedTotalCents: checkIn.calculated_total_cents,
    hourOverage:
      checkIn.return_meter_hours === null
        ? 0
        : calculateHourOverage(
            Number(snapshot.checkoutMeterHours ?? 0),
            Number(checkIn.return_meter_hours),
            Number(snapshot.maxContractHours ?? 0)
          ),
    fuelDeficitGallons:
      checkIn.return_fuel_percent === null
        ? 0
        : calculateFuelDeficitGallons(
            Number(snapshot.fuelTankCapacityGallons ?? 0),
            Number(checkIn.return_fuel_percent),
            Number(snapshot.checkoutFuelPercent ?? 100)
          ),
    damageNotes: checkIn.damage_notes,
    approvalMethod: checkIn.approval_method,
    signedBy: checkIn.signed_by,
    signedAt: checkIn.signed_at ? checkIn.signed_at.toISOString() : null,
    decisionNote: checkIn.decision_note,
    photos,
    damageItems: damages,
  };
}

export async function mapPhotos(tenantId: string, checkInId: string): Promise<PhotoView[]> {
  const rows = await listPhotos(tenantId, checkInId);
  const storage = getPhotoStorage();

  return Promise.all(
    rows.map(async (row) => ({
      id: row.id,
      viewAngle: row.view_angle,
      label: row.label,
      mimeType: row.mime_type,
      byteSize: row.byte_size,
      sha256: row.sha256,
      capturedAt: row.captured_at.toISOString(),
      url: await storage.signedReadUrl(row.storage_key, PHOTO_URL_TTL_SECONDS),
    }))
  );
}

/** Rates stored with the check-in, so later price changes cannot alter it. */
export function ratesFromSnapshot(snapshot: Record<string, number> | null): FeeRates {
  const value = snapshot ?? {};
  return {
    fuelTankCapacityGallons: Number(value.fuelTankCapacityGallons ?? 0),
    fuelPriceCentsPerGallon: Number(value.fuelPriceCentsPerGallon ?? 0),
    hourRateCentsPerHour: Number(value.hourRateCentsPerHour ?? 0),
    checkoutFuelPercent: Number(value.checkoutFuelPercent ?? 100),
    maxContractHours: Number(value.maxContractHours ?? 0),
  };
}

/**
 * Save a return.
 *
 * A draft or pending check-in is updated in place. A signed or disputed one is
 * immutable, so a correction becomes a new linked revision.
 */
export async function saveCheckIn(
  tenantId: string,
  userId: string,
  technicianName: string,
  input: CheckInWriteInput,
  contract: ContractSnapshot
): Promise<CheckInRow> {
  const existing = await getLatestCheckInForContract(tenantId, input.contractId);
  const immutable = existing?.status === 'signed' || existing?.status === 'disputed';

  const rates: FeeRates = {
    fuelTankCapacityGallons: contract.fuelTankCapacityGallons,
    fuelPriceCentsPerGallon: contract.fuelPriceCentsPerGallon,
    hourRateCentsPerHour: contract.hourRateCentsPerHour,
    checkoutFuelPercent: contract.outgoingFuelPercent,
    maxContractHours: contract.maxContractHours,
  };

  const damageCents = input.damageItems.reduce(
    (sum, item) => sum + Math.max(0, Math.round(item.estimatedCostCents)),
    0
  );

  const fees = calculateSettlement(
    rates,
    {
      checkoutMeterHours: contract.outgoingMeterHours,
      returnMeterHours: input.returnMeterHours as number,
      returnFuelPercent: input.returnFuelPercent as number,
    },
    damageCents
  );

  const snapshot = {
    fuelTankCapacityGallons: contract.fuelTankCapacityGallons,
    fuelPriceCentsPerGallon: contract.fuelPriceCentsPerGallon,
    hourRateCentsPerHour: contract.hourRateCentsPerHour,
    checkoutFuelPercent: contract.outgoingFuelPercent,
    maxContractHours: contract.maxContractHours,
    checkoutMeterHours: contract.outgoingMeterHours,
    equipmentId: contract.equipmentId,
    capturedAt: new Date().toISOString(),
  };

  return withTransaction(async (client) => {
    const inserted = immutable
      ? await insertCheckInRow(client, {
          tenantId,
          userId,
          technicianName,
          input,
          contract,
          fees,
          snapshot,
          revisionOfId: existing?.id ?? null,
          revisionNumber: (existing?.revision_number ?? 0) + 1,
        })
      : existing
      ? await updateCheckInRow(client, {
          tenantId,
          userId,
          technicianName,
          input,
          fees,
          snapshot,
          checkInId: existing.id,
        })
      : await insertCheckInRow(client, {
          tenantId,
          userId,
          technicianName,
          input,
          contract,
          fees,
          snapshot,
          revisionOfId: null,
          revisionNumber: 1,
        });

    const row = inserted.rows[0];
    if (!row) {
      throw new Error('This return was signed while you were editing it. Reload and try again.');
    }

    await client.query('DELETE FROM damage_items WHERE check_in_id = $1', [row.id]);

    for (const item of input.damageItems) {
      await client.query(
        `INSERT INTO damage_items (
           tenant_id, check_in_id, photo_id, view_angle, x_percent, y_percent,
           severity, title, notes, estimated_cost_cents
         ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
        [
          tenantId,
          row.id,
          item.photoId ?? null,
          item.viewAngle,
          item.xPercent,
          item.yPercent,
          item.severity,
          item.title,
          item.notes,
          Math.max(0, Math.round(item.estimatedCostCents)),
        ]
      );
    }

    await client.query(
      `INSERT INTO approval_events (tenant_id, check_in_id, event_type, actor_type, actor_id, actor_name, payload)
       VALUES ($1,$2,$3,'staff',$4,$5,$6::jsonb)`,
      [
        tenantId,
        row.id,
        immutable ? 'revision_created' : existing ? 'updated' : 'created',
        userId,
        technicianName,
        JSON.stringify({
          approvalMethod: input.approvalMethod,
          calculatedTotalCents: fees.totalCents,
          ...(immutable ? { correctsCheckInId: existing?.id } : {}),
        }),
      ]
    );

    return row;
  });
}

interface CheckInWriteContext {
  tenantId: string;
  userId: string;
  technicianName: string;
  input: CheckInWriteInput;
  contract?: ContractSnapshot;
  fees: ReturnType<typeof calculateSettlement>;
  snapshot: Record<string, number | string>;
  checkInId?: string;
  revisionOfId?: string | null;
  revisionNumber?: number;
}

async function insertCheckInRow(
  client: import('pg').PoolClient,
  context: CheckInWriteContext
): Promise<{ rows: CheckInRow[] }> {
  const { tenantId, userId, technicianName, input, contract, fees, snapshot } = context;
  return client.query<CheckInRow>(
    `INSERT INTO check_ins (
       tenant_id, contract_id, revision_of_id, revision_number, status, technician_user_id,
       technician_name, return_meter_hours, return_fuel_percent, rate_snapshot,
       calculated_fuel_cents, calculated_hour_cents, calculated_damage_cents,
       calculated_total_cents, damage_notes, approval_method
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb,$11,$12,$13,$14,$15,$16)
     RETURNING *`,
    [
      tenantId,
      input.contractId,
      context.revisionOfId ?? null,
      context.revisionNumber ?? 1,
      input.approvalMethod === 'tech_on_glass' ? 'pending_signature' : 'pending_signature',
      userId,
      technicianName,
      input.returnMeterHours,
      input.returnFuelPercent,
      JSON.stringify(snapshot),
      fees.fuelCents,
      fees.hourCents,
      fees.damageCents,
      fees.totalCents,
      input.damageNotes,
      input.approvalMethod,
    ]
  );
}

async function updateCheckInRow(
  client: import('pg').PoolClient,
  context: CheckInWriteContext
): Promise<{ rows: CheckInRow[] }> {
  const { tenantId, userId, technicianName, input, fees, snapshot } = context;
  return client.query<CheckInRow>(
    `UPDATE check_ins
        SET status = $2,
            technician_user_id = $3,
            technician_name = $4,
            return_meter_hours = $5,
            return_fuel_percent = $6,
            rate_snapshot = $7::jsonb,
            calculated_fuel_cents = $8,
            calculated_hour_cents = $9,
            calculated_damage_cents = $10,
            calculated_total_cents = $11,
            damage_notes = $12,
            approval_method = $13,
            updated_at = now()
      WHERE id = $1 AND tenant_id = $14 AND status IN ('draft','pending_signature')
      RETURNING *`,
    [
      context.checkInId,
      'pending_signature',
      userId,
      technicianName,
      input.returnMeterHours,
      input.returnFuelPercent,
      JSON.stringify(snapshot),
      fees.fuelCents,
      fees.hourCents,
      fees.damageCents,
      fees.totalCents,
      input.damageNotes,
      input.approvalMethod,
      tenantId,
    ]
  );
}

export interface ContractSnapshot {
  id: string;
  equipmentId: string;
  outgoingMeterHours: number;
  maxContractHours: number;
  outgoingFuelPercent: number;
  fuelTankCapacityGallons: number;
  fuelPriceCentsPerGallon: number;
  hourRateCentsPerHour: number;
}

export async function recordCustomerDecision(input: {
  tenantId: string;
  checkIn: CheckInRow;
  decision: 'signed' | 'disputed';
  signedBy: string;
  note: string;
  signaturePath?: string | null;
  actorType?: 'staff' | 'customer';
}): Promise<boolean> {
  const { tenantId, checkIn } = input;
  const actorType = input.actorType ?? 'customer';

  return withTransaction(async (client) => {
    const locked = await client.query<CheckInRow>(
      'SELECT * FROM check_ins WHERE id = $1 AND tenant_id = $2 FOR UPDATE',
      [checkIn.id, tenantId]
    );
    const row = locked.rows[0];
    if (!row) return false;
    if (row.status !== 'pending_signature') return false;

    const damages = await client.query<DamageRow>(
      'SELECT * FROM damage_items WHERE check_in_id = $1',
      [checkIn.id]
    );
    const photos = await client.query<PhotoRow>(
      'SELECT * FROM photos WHERE check_in_id = $1',
      [checkIn.id]
    );

    const snapshotInput: SnapshotInput = {
      checkInId: row.id,
      readings: {
        returnMeterHours:
          row.return_meter_hours === null ? null : Number(row.return_meter_hours),
        returnFuelPercent:
          row.return_fuel_percent === null ? null : Number(row.return_fuel_percent),
      },
      money: {
        fuelCents: row.calculated_fuel_cents,
        hourCents: row.calculated_hour_cents,
        damageCents: row.calculated_damage_cents,
        totalCents: row.calculated_total_cents,
      },
      damageItems: damages.rows.map((item) => ({
        viewAngle: item.view_angle,
        xPercent: Number(item.x_percent),
        yPercent: Number(item.y_percent),
        severity: item.severity,
        title: item.title,
        estimatedCostCents: item.estimated_cost_cents,
      })),
      photos: photos.rows.map((photo) => ({
        viewAngle: photo.view_angle,
        sha256: photo.sha256,
      })),
    };

    const hash = snapshotHash(snapshotInput);

    await client.query(
      `UPDATE check_ins
          SET status = $2,
              signed_by = $3,
              signed_at = now(),
              decision_note = $4,
              signature_path = COALESCE($5, signature_path),
              snapshot_hash = $6,
              updated_at = now()
        WHERE id = $1`,
      [
        row.id,
        input.decision,
        input.signedBy,
        input.note || null,
        input.signaturePath ?? null,
        hash,
      ]
    );

    await client.query(
      `INSERT INTO approval_events (tenant_id, check_in_id, event_type, actor_type, actor_id, actor_name, payload, snapshot_hash)
       VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb,$8)`,
      [
        tenantId,
        row.id,
        input.decision === 'signed' ? 'signed' : 'disputed',
        actorType,
        input.signedBy,
        input.signedBy,
        JSON.stringify({ note: input.note || null }),
        hash,
      ]
    );

    await client.query(
      `UPDATE contracts
          SET status = $2, returned_at = now(), updated_at = now()
        WHERE id = $1`,
      [row.contract_id, input.decision === 'signed' ? 'signed_and_closed' : 'disputed']
    );

    await client.query(
      `UPDATE sign_links SET revoked_at = now() WHERE check_in_id = $1 AND revoked_at IS NULL`,
      [row.id]
    );

    return true;
  });
}

export async function attachPhoto(input: {
  tenantId: string;
  checkInId: string;
  viewAngle: ViewAngle;
  label: string;
  storageKey: string;
  mimeType: string;
  byteSize: number;
  sha256: string;
  capturedAt: Date;
  userId: string;
}): Promise<{ id: string; replacedStorageKey: string | null }> {
  return withTransaction(async (client) => {
    const existing = await client.query<{ id: string; storage_key: string }>(
      'SELECT id, storage_key FROM photos WHERE check_in_id = $1 AND view_angle = $2',
      [input.checkInId, input.viewAngle]
    );

    const inserted = await client.query<{ id: string }>(
      `INSERT INTO photos (
         tenant_id, check_in_id, view_angle, label, storage_key, mime_type, byte_size, sha256, captured_at, uploaded_by_user_id
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       ON CONFLICT (check_in_id, view_angle)
       DO UPDATE SET label = EXCLUDED.label, storage_key = EXCLUDED.storage_key,
                     mime_type = EXCLUDED.mime_type, byte_size = EXCLUDED.byte_size,
                     sha256 = EXCLUDED.sha256, captured_at = EXCLUDED.captured_at,
                     uploaded_by_user_id = EXCLUDED.uploaded_by_user_id
       RETURNING id`,
      [
        input.tenantId,
        input.checkInId,
        input.viewAngle,
        input.label,
        input.storageKey,
        input.mimeType,
        input.byteSize,
        input.sha256,
        input.capturedAt.toISOString(),
        input.userId,
      ]
    );

    const previous = existing.rows[0];
    return {
      id: inserted.rows[0].id,
      replacedStorageKey:
        previous && previous.storage_key !== input.storageKey ? previous.storage_key : null,
    };
  });
}

export async function removePhoto(tenantId: string, photoId: string): Promise<void> {
  await query('DELETE FROM photos WHERE tenant_id = $1 AND id = $2', [tenantId, photoId]);
}
