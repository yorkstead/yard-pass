import 'server-only';

import { query, queryOne } from '@/lib/db/client';
import type { EquipmentView, FuelType } from '@/lib/domain/types';

interface EquipmentRow {
  id: string;
  unit_number: string;
  name: string;
  make: string;
  model: string;
  serial_number: string;
  fuel_type: FuelType;
  fuel_tank_capacity_gallons: string | number;
  fuel_price_cents_per_gallon: number;
  hour_rate_cents_per_hour: number;
  standard_daily_hours: string | number;
  preview_image_path: string;
  yard_location: string;
}

export function mapEquipment(row: EquipmentRow): EquipmentView {
  return {
    id: row.id,
    unitNumber: row.unit_number,
    name: row.name,
    make: row.make,
    model: row.model,
    serialNumber: row.serial_number,
    fuelType: row.fuel_type,
    fuelTankCapacityGallons: Number(row.fuel_tank_capacity_gallons),
    fuelPriceCentsPerGallon: row.fuel_price_cents_per_gallon,
    hourRateCentsPerHour: row.hour_rate_cents_per_hour,
    standardDailyHours: Number(row.standard_daily_hours),
    previewImagePath: row.preview_image_path,
    yardLocation: row.yard_location,
  };
}

export async function listEquipment(tenantId: string): Promise<EquipmentView[]> {
  const rows = await query<EquipmentRow>(
    'SELECT * FROM equipment WHERE tenant_id = $1 ORDER BY unit_number',
    [tenantId]
  );
  return rows.map(mapEquipment);
}

export async function getEquipment(tenantId: string, id: string): Promise<EquipmentView | null> {
  const row = await queryOne<EquipmentRow>(
    'SELECT * FROM equipment WHERE tenant_id = $1 AND id = $2',
    [tenantId, id]
  );
  return row ? mapEquipment(row) : null;
}

export async function createEquipment(
  tenantId: string,
  input: Omit<EquipmentView, 'id'>
): Promise<string> {
  const row = await queryOne<{ id: string }>(
    `INSERT INTO equipment (
       tenant_id, unit_number, name, make, model, serial_number, fuel_type,
       fuel_tank_capacity_gallons, fuel_price_cents_per_gallon, hour_rate_cents_per_hour,
       standard_daily_hours, preview_image_path, yard_location
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING id`,
    [
      tenantId,
      input.unitNumber,
      input.name,
      input.make,
      input.model,
      input.serialNumber,
      input.fuelType,
      input.fuelTankCapacityGallons,
      input.fuelPriceCentsPerGallon,
      input.hourRateCentsPerHour,
      input.standardDailyHours,
      input.previewImagePath,
      input.yardLocation,
    ]
  );
  if (!row) throw new Error('Could not save the machine.');
  return row.id;
}
