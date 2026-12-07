import 'server-only';

import { query, queryOne } from '@/lib/db/client';
import { getEquipment } from './equipment';
import {
  getLatestCheckInForContract,
  mapCheckInView,
  type ContractSnapshot,
} from './check-ins';
import type { ContractStatus, ContractView } from '@/lib/domain/types';

interface ContractRow {
  id: string;
  tenant_id: string;
  contract_number: string;
  customer_name: string;
  company: string;
  phone: string;
  email: string;
  equipment_id: string;
  status: ContractStatus;
  checkout_date: Date | string;
  due_date: Date | string;
  outgoing_meter_hours: string | number;
  max_contract_hours: string | number;
  outgoing_fuel_percent: string | number;
  outgoing_notes: string;
  arrived_at: Date | null;
  returned_at: Date | null;
}

function toDateOnly(value: Date | string): string {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value).slice(0, 10);
}

export async function mapContractView(row: ContractRow): Promise<ContractView> {
  const checkIn = await getLatestCheckInForContract(row.tenant_id, row.id);
  return {
    id: row.id,
    contractNumber: row.contract_number,
    customerName: row.customer_name,
    company: row.company,
    phone: row.phone,
    email: row.email,
    equipmentId: row.equipment_id,
    status: row.status,
    checkoutDate: toDateOnly(row.checkout_date),
    dueDate: toDateOnly(row.due_date),
    outgoingMeterHours: Number(row.outgoing_meter_hours),
    maxContractHours: Number(row.max_contract_hours),
    outgoingFuelPercent: Number(row.outgoing_fuel_percent),
    outgoingNotes: row.outgoing_notes,
    arrivedAt: row.arrived_at ? row.arrived_at.toISOString() : null,
    returnedAt: row.returned_at ? row.returned_at.toISOString() : null,
    checkIn: checkIn ? await mapCheckInView(checkIn) : null,
  };
}

export async function listContracts(tenantId: string): Promise<ContractView[]> {
  const rows = await query<ContractRow>(
    `SELECT * FROM contracts WHERE tenant_id = $1 ORDER BY created_at DESC`,
    [tenantId]
  );
  return Promise.all(rows.map((row) => mapContractView(row)));
}

export async function getContract(tenantId: string, id: string): Promise<ContractView | null> {
  const row = await queryOne<ContractRow>(
    'SELECT * FROM contracts WHERE tenant_id = $1 AND id = $2',
    [tenantId, id]
  );
  if (!row) return null;
  return mapContractView(row);
}

/** The contract and machine rates the server needs to calculate the closeout. */
export async function contractSnapshot(
  tenantId: string,
  contractId: string
): Promise<ContractSnapshot | null> {
  const row = await queryOne<{
    id: string;
    equipment_id: string;
    outgoing_meter_hours: string | number;
    max_contract_hours: string | number;
    outgoing_fuel_percent: string | number;
  }>(
    `SELECT id, equipment_id, outgoing_meter_hours, max_contract_hours, outgoing_fuel_percent
       FROM contracts WHERE tenant_id = $1 AND id = $2`,
    [tenantId, contractId]
  );
  if (!row) return null;

  const equipment = await getEquipment(tenantId, row.equipment_id);
  if (!equipment) return null;

  return {
    id: row.id,
    equipmentId: equipment.id,
    outgoingMeterHours: Number(row.outgoing_meter_hours),
    maxContractHours: Number(row.max_contract_hours),
    outgoingFuelPercent: Number(row.outgoing_fuel_percent),
    fuelTankCapacityGallons: equipment.fuelTankCapacityGallons,
    fuelPriceCentsPerGallon: equipment.fuelPriceCentsPerGallon,
    hourRateCentsPerHour: equipment.hourRateCentsPerHour,
  };
}

export async function createContract(
  tenantId: string,
  userId: string,
  input: {
    contractNumber: string;
    customerName: string;
    company: string;
    phone: string;
    email: string;
    equipmentId: string;
    checkoutDate: string;
    dueDate: string;
    outgoingMeterHours: number;
    maxContractHours: number;
    outgoingFuelPercent: number;
    outgoingNotes: string;
    status: ContractStatus;
  }
): Promise<string> {
  const row = await queryOne<{ id: string }>(
    `INSERT INTO contracts (
       tenant_id, contract_number, customer_name, company, phone, email, equipment_id,
       status, checkout_date, due_date, outgoing_meter_hours, max_contract_hours,
       outgoing_fuel_percent, outgoing_notes, arrived_at, created_by_user_id
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,now(),$15)
     RETURNING id`,
    [
      tenantId,
      input.contractNumber,
      input.customerName,
      input.company,
      input.phone,
      input.email,
      input.equipmentId,
      input.status,
      input.checkoutDate,
      input.dueDate,
      input.outgoingMeterHours,
      input.maxContractHours,
      input.outgoingFuelPercent,
      input.outgoingNotes,
      userId,
    ]
  );
  if (!row) throw new Error('Could not save the contract.');
  return row.id;
}

export async function setContractStatus(
  tenantId: string,
  contractId: string,
  status: ContractStatus
): Promise<void> {
  await query(
    `UPDATE contracts SET status = $3, updated_at = now()
      WHERE tenant_id = $1 AND id = $2`,
    [tenantId, contractId, status]
  );
}
