import { eq } from 'drizzle-orm';
import { getDb, getPool } from './index';
import { yards, equipmentAssets, rentalContracts, returnCheckIns } from './schema';
import { DEFAULT_YARD_PROFILE } from '@/lib/yard-store';
import { INITIAL_EQUIPMENT, INITIAL_CONTRACTS, INITIAL_CHECKINS } from '@/lib/sample-data';

let schemaInitPromise: Promise<void> | null = null;

export async function ensureSchemaInitialized(): Promise<void> {
  if (schemaInitPromise) {
    return schemaInitPromise;
  }

  schemaInitPromise = (async () => {
    const pool = getPool();
    await pool.query(`
      CREATE TABLE IF NOT EXISTS yards (
        id VARCHAR(64) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        slug VARCHAR(128) NOT NULL UNIQUE,
        logo_url TEXT,
        phone VARCHAR(64) NOT NULL,
        email VARCHAR(255) NOT NULL,
        address TEXT NOT NULL,
        diesel_price_per_gallon NUMERIC(6, 2) NOT NULL DEFAULT 7.50,
        unleaded_price_per_gallon NUMERIC(6, 2) NOT NULL DEFAULT 5.50,
        default_overtime_hourly_rate NUMERIC(6, 2) NOT NULL DEFAULT 65.00,
        return_disclaimer TEXT NOT NULL,
        tech_pin VARCHAR(128) NOT NULL DEFAULT '4420',
        manager_pin VARCHAR(128) NOT NULL DEFAULT '9900',
        pilot_mode_enabled BOOLEAN NOT NULL DEFAULT FALSE,
        is_demo BOOLEAN NOT NULL DEFAULT FALSE,
        expires_at TIMESTAMPTZ,
        last_demo_reset_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      ALTER TABLE yards ADD COLUMN IF NOT EXISTS is_demo BOOLEAN NOT NULL DEFAULT FALSE;
      ALTER TABLE yards ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ;
      ALTER TABLE yards ADD COLUMN IF NOT EXISTS last_demo_reset_at TIMESTAMPTZ;

      CREATE TABLE IF NOT EXISTS equipment_assets (
        id VARCHAR(64) PRIMARY KEY,
        yard_id VARCHAR(64) NOT NULL REFERENCES yards(id) ON DELETE CASCADE,
        unit_number VARCHAR(64) NOT NULL,
        serial_number VARCHAR(128) NOT NULL,
        name VARCHAR(255) NOT NULL,
        model VARCHAR(128) NOT NULL,
        make VARCHAR(128) NOT NULL,
        category VARCHAR(64) NOT NULL,
        fuel_tank_capacity_gallons NUMERIC(6, 2) NOT NULL,
        fuel_type VARCHAR(32) NOT NULL DEFAULT 'diesel',
        fuel_price_per_gallon NUMERIC(6, 2) NOT NULL,
        hour_rate_overtime NUMERIC(6, 2) NOT NULL,
        standard_daily_hours INT NOT NULL DEFAULT 8,
        preview_image TEXT NOT NULL,
        yard_location VARCHAR(128) NOT NULL,
        current_meter_hours NUMERIC(8, 1) NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS rental_contracts (
        id VARCHAR(64) PRIMARY KEY,
        yard_id VARCHAR(64) NOT NULL REFERENCES yards(id) ON DELETE CASCADE,
        equipment_id VARCHAR(64) NOT NULL REFERENCES equipment_assets(id) ON DELETE RESTRICT,
        contract_number VARCHAR(64) NOT NULL UNIQUE,
        customer_name VARCHAR(255) NOT NULL,
        company VARCHAR(255) NOT NULL,
        phone VARCHAR(64) NOT NULL,
        email VARCHAR(255) NOT NULL,
        checkout_date VARCHAR(32) NOT NULL,
        due_date VARCHAR(32) NOT NULL,
        return_date VARCHAR(64),
        outgoing_meter_hours NUMERIC(8, 1) NOT NULL,
        max_contract_hours NUMERIC(8, 1) NOT NULL,
        outgoing_fuel_percent INT NOT NULL DEFAULT 100,
        outgoing_notes TEXT NOT NULL DEFAULT '',
        status VARCHAR(32) NOT NULL DEFAULT 'at_gate_pending',
        check_in_id VARCHAR(64),
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS return_check_ins (
        id VARCHAR(64) PRIMARY KEY,
        yard_id VARCHAR(64) NOT NULL REFERENCES yards(id) ON DELETE CASCADE,
        contract_id VARCHAR(64) NOT NULL REFERENCES rental_contracts(id) ON DELETE RESTRICT,
        equipment_id VARCHAR(64) NOT NULL REFERENCES equipment_assets(id) ON DELETE RESTRICT,
        timestamp VARCHAR(64) NOT NULL,
        tech_name VARCHAR(255) NOT NULL,
        return_meter_hours NUMERIC(8, 1) NOT NULL,
        return_fuel_percent NUMERIC(5, 1) NOT NULL,
        calculated_fuel_deficit_gallons NUMERIC(6, 2) NOT NULL,
        calculated_fuel_cost NUMERIC(8, 2) NOT NULL,
        calculated_hour_overage NUMERIC(6, 1) NOT NULL,
        calculated_hour_cost NUMERIC(8, 2) NOT NULL,
        damage_notes TEXT NOT NULL DEFAULT '',
        damage_total_cost NUMERIC(8, 2) NOT NULL DEFAULT 0.00,
        photos_json JSONB NOT NULL DEFAULT '[]'::jsonb,
        damage_annotations_json JSONB NOT NULL DEFAULT '[]'::jsonb,
        customer_signature TEXT,
        signed_at VARCHAR(64),
        signed_by VARCHAR(255),
        approval_method VARCHAR(64) NOT NULL,
        status VARCHAR(32) NOT NULL DEFAULT 'draft',
        access_token VARCHAR(64) NOT NULL UNIQUE,
        is_locked BOOLEAN NOT NULL DEFAULT FALSE,
        locked_at VARCHAR(64),
        audit_hash VARCHAR(64),
        reconciled_in_erp BOOLEAN NOT NULL DEFAULT FALSE,
        reconciled_in_erp_at VARCHAR(64),
        reconciled_by VARCHAR(255),
        erp_reference_number VARCHAR(128),
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE INDEX IF NOT EXISTS idx_equipment_assets_yard ON equipment_assets(yard_id);
      CREATE INDEX IF NOT EXISTS idx_rental_contracts_yard ON rental_contracts(yard_id);
      CREATE INDEX IF NOT EXISTS idx_return_check_ins_yard ON return_check_ins(yard_id);
      CREATE INDEX IF NOT EXISTS idx_return_check_ins_contract ON return_check_ins(contract_id);
    `);
  })().catch((err) => {
    schemaInitPromise = null;
    throw err;
  });

  return schemaInitPromise;
}

export async function ensureDefaultYardSeeded(yardId: string = DEFAULT_YARD_PROFILE.id) {
  await ensureSchemaInitialized();
  const db = getDb();

  const existingYard = await db.select().from(yards).where(eq(yards.id, yardId)).limit(1);
  if (existingYard.length > 0) {
    return existingYard[0];
  }

  // Seed default yard profile
  const [createdYard] = await db
    .insert(yards)
    .values({
      id: DEFAULT_YARD_PROFILE.id,
      name: DEFAULT_YARD_PROFILE.name,
      slug: DEFAULT_YARD_PROFILE.slug,
      logoUrl: DEFAULT_YARD_PROFILE.logoUrl || null,
      phone: DEFAULT_YARD_PROFILE.phone,
      email: DEFAULT_YARD_PROFILE.email,
      address: DEFAULT_YARD_PROFILE.address,
      dieselPricePerGallon: DEFAULT_YARD_PROFILE.dieselPricePerGallon.toFixed(2),
      unleadedPricePerGallon: DEFAULT_YARD_PROFILE.unleadedPricePerGallon.toFixed(2),
      defaultOvertimeHourlyRate: DEFAULT_YARD_PROFILE.defaultOvertimeHourlyRate.toFixed(2),
      returnDisclaimer: DEFAULT_YARD_PROFILE.returnDisclaimer,
      techPin: DEFAULT_YARD_PROFILE.techPin,
      managerPin: DEFAULT_YARD_PROFILE.managerPin,
      pilotModeEnabled: DEFAULT_YARD_PROFILE.pilotModeEnabled,
    })
    .onConflictDoNothing()
    .returning();

  // Seed initial fleet units
  for (const eqItem of INITIAL_EQUIPMENT) {
    await db
      .insert(equipmentAssets)
      .values({
        id: eqItem.id,
        yardId: DEFAULT_YARD_PROFILE.id,
        unitNumber: eqItem.unitNumber,
        serialNumber: eqItem.serialNumber,
        name: eqItem.name,
        model: eqItem.model,
        make: eqItem.make,
        category: eqItem.category,
        fuelTankCapacityGallons: eqItem.fuelTankCapacityGallons.toFixed(2),
        fuelType: eqItem.fuelType,
        fuelPricePerGallon: eqItem.fuelPricePerGallon.toFixed(2),
        hourRateOvertime: eqItem.hourRateOvertime.toFixed(2),
        standardDailyHours: eqItem.standardDailyHours,
        previewImage: eqItem.previewImage,
        yardLocation: eqItem.yardLocation,
        currentMeterHours: eqItem.currentMeterHours.toFixed(1),
      })
      .onConflictDoNothing();
  }

  // Seed initial contracts
  for (const contract of INITIAL_CONTRACTS) {
    await db
      .insert(rentalContracts)
      .values({
        id: contract.id,
        yardId: DEFAULT_YARD_PROFILE.id,
        equipmentId: contract.equipmentId,
        contractNumber: contract.contractNumber,
        customerName: contract.customerName,
        company: contract.company,
        phone: contract.phone,
        email: contract.email,
        checkoutDate: contract.checkoutDate,
        dueDate: contract.dueDate,
        returnDate: contract.returnDate || null,
        outgoingMeterHours: contract.outgoingMeterHours.toFixed(1),
        maxContractHours: contract.maxContractHours.toFixed(1),
        outgoingFuelPercent: contract.outgoingFuelPercent,
        outgoingNotes: contract.outgoingNotes,
        status: contract.status,
        checkInId: contract.checkInId || null,
      })
      .onConflictDoNothing();
  }

  // Seed initial closed check-in
  for (const chk of INITIAL_CHECKINS) {
    await db
      .insert(returnCheckIns)
      .values({
        id: chk.id,
        yardId: DEFAULT_YARD_PROFILE.id,
        contractId: chk.contractId,
        equipmentId: chk.equipmentId,
        timestamp: chk.timestamp,
        techName: chk.techName,
        returnMeterHours: chk.returnMeterHours.toFixed(1),
        returnFuelPercent: chk.returnFuelPercent.toFixed(1),
        calculatedFuelDeficitGallons: chk.calculatedFuelDeficitGallons.toFixed(2),
        calculatedFuelCost: chk.calculatedFuelCost.toFixed(2),
        calculatedHourOverage: chk.calculatedHourOverage.toFixed(1),
        calculatedHourCost: chk.calculatedHourCost.toFixed(2),
        damageNotes: chk.damageNotes,
        damageTotalCost: chk.damageTotalCost.toFixed(2),
        photosJson: chk.photos,
        damageAnnotationsJson: chk.damageAnnotations,
        customerSignature: chk.customerSignature || null,
        signedAt: chk.signedAt || null,
        signedBy: chk.signedBy || null,
        approvalMethod: chk.approvalMethod,
        status: chk.status,
        accessToken: chk.accessToken,
        isLocked: chk.isLocked,
        lockedAt: chk.lockedAt || null,
        auditHash: chk.auditHash || null,
        reconciledInErp: Boolean(chk.reconciledInErp),
        reconciledInErpAt: chk.reconciledInErpAt || null,
        reconciledBy: chk.reconciledBy || null,
        erpReferenceNumber: chk.erpReferenceNumber || null,
      })
      .onConflictDoNothing();
  }

  if (createdYard) return createdYard;
  const [fallbackYard] = await db.select().from(yards).where(eq(yards.id, yardId)).limit(1);
  return fallbackYard;
}
