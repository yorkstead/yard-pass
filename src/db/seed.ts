import { eq, sql } from 'drizzle-orm';
import { getPublicBranding } from '@/config/runtime';
import { getDb } from './index';
import { yards, equipmentAssets, rentalContracts, returnCheckIns } from './schema';
import { DEFAULT_YARD_PROFILE } from '@/lib/yard-store';
import { INITIAL_EQUIPMENT, INITIAL_CONTRACTS, INITIAL_CHECKINS } from '@/lib/sample-data';

let schemaInitPromise: Promise<void> | null = null;

const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS yards (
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
  )`,
  `ALTER TABLE yards ADD COLUMN IF NOT EXISTS is_demo BOOLEAN NOT NULL DEFAULT FALSE`,
  `ALTER TABLE yards ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ`,
  `ALTER TABLE yards ADD COLUMN IF NOT EXISTS last_demo_reset_at TIMESTAMPTZ`,
  `CREATE TABLE IF NOT EXISTS equipment_assets (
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
  )`,
  `CREATE TABLE IF NOT EXISTS rental_contracts (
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
  )`,
  `CREATE TABLE IF NOT EXISTS return_check_ins (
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
  )`,
  `CREATE INDEX IF NOT EXISTS idx_equipment_assets_yard ON equipment_assets(yard_id)`,
  `CREATE INDEX IF NOT EXISTS idx_rental_contracts_yard ON rental_contracts(yard_id)`,
  `CREATE INDEX IF NOT EXISTS idx_return_check_ins_yard ON return_check_ins(yard_id)`,
  `CREATE INDEX IF NOT EXISTS idx_return_check_ins_contract ON return_check_ins(contract_id)`,
  `ALTER TABLE return_check_ins ADD COLUMN IF NOT EXISTS fuel_cents INTEGER NOT NULL DEFAULT 0`,
  `ALTER TABLE return_check_ins ADD COLUMN IF NOT EXISTS hour_cents INTEGER NOT NULL DEFAULT 0`,
  `ALTER TABLE return_check_ins ADD COLUMN IF NOT EXISTS damage_cents INTEGER NOT NULL DEFAULT 0`,
  `ALTER TABLE return_check_ins ADD COLUMN IF NOT EXISTS total_cents INTEGER NOT NULL DEFAULT 0`,
  `ALTER TABLE return_check_ins ADD COLUMN IF NOT EXISTS rate_snapshot JSONB`,
  `ALTER TABLE return_check_ins ADD COLUMN IF NOT EXISTS snapshot_hash VARCHAR(64)`,
  `ALTER TABLE return_check_ins ADD COLUMN IF NOT EXISTS revision_of_id VARCHAR(64)`,
  `ALTER TABLE return_check_ins ADD COLUMN IF NOT EXISTS revision_number INTEGER NOT NULL DEFAULT 1`,
  `CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(64) PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    display_name VARCHAR(255) NOT NULL,
    password_hash TEXT NOT NULL,
    pin_hash TEXT,
    failed_pin_attempts INTEGER NOT NULL DEFAULT 0,
    pin_locked_until TIMESTAMPTZ,
    disabled_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS memberships (
    id VARCHAR(64) PRIMARY KEY,
    user_id VARCHAR(64) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    yard_id VARCHAR(64) NOT NULL REFERENCES yards(id) ON DELETE CASCADE,
    role VARCHAR(32) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS memberships_user_yard_idx ON memberships(user_id, yard_id)`,
  `CREATE INDEX IF NOT EXISTS memberships_yard_idx ON memberships(yard_id)`,
  `CREATE TABLE IF NOT EXISTS sessions (
    id VARCHAR(64) PRIMARY KEY,
    token_hash VARCHAR(64) NOT NULL UNIQUE,
    user_id VARCHAR(64) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    yard_id VARCHAR(64) NOT NULL REFERENCES yards(id) ON DELETE CASCADE,
    role VARCHAR(32) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ
  )`,
  `CREATE INDEX IF NOT EXISTS sessions_user_idx ON sessions(user_id)`,
  `CREATE INDEX IF NOT EXISTS sessions_yard_idx ON sessions(yard_id)`,
  `CREATE TABLE IF NOT EXISTS photos (
    id VARCHAR(64) PRIMARY KEY,
    yard_id VARCHAR(64) NOT NULL REFERENCES yards(id) ON DELETE CASCADE,
    check_in_id VARCHAR(64) NOT NULL REFERENCES return_check_ins(id) ON DELETE CASCADE,
    view_angle VARCHAR(32) NOT NULL,
    storage_key TEXT NOT NULL UNIQUE,
    content_type VARCHAR(64) NOT NULL,
    byte_size INTEGER NOT NULL,
    sha256 VARCHAR(64) NOT NULL,
    uploaded_by_user_id VARCHAR(64),
    captured_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS photos_checkin_idx ON photos(check_in_id)`,
  `CREATE INDEX IF NOT EXISTS photos_yard_idx ON photos(yard_id)`,
  `CREATE TABLE IF NOT EXISTS damage_items (
    id VARCHAR(64) PRIMARY KEY,
    yard_id VARCHAR(64) NOT NULL REFERENCES yards(id) ON DELETE CASCADE,
    check_in_id VARCHAR(64) NOT NULL REFERENCES return_check_ins(id) ON DELETE CASCADE,
    photo_id VARCHAR(64) REFERENCES photos(id) ON DELETE SET NULL,
    view_angle VARCHAR(32) NOT NULL,
    x_percent INTEGER NOT NULL,
    y_percent INTEGER NOT NULL,
    severity VARCHAR(32) NOT NULL,
    title VARCHAR(200) NOT NULL,
    notes TEXT NOT NULL DEFAULT '',
    estimated_cost_cents INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS damage_items_checkin_idx ON damage_items(check_in_id)`,
  `CREATE TABLE IF NOT EXISTS sign_links (
    id VARCHAR(64) PRIMARY KEY,
    yard_id VARCHAR(64) NOT NULL REFERENCES yards(id) ON DELETE CASCADE,
    check_in_id VARCHAR(64) NOT NULL REFERENCES return_check_ins(id) ON DELETE CASCADE,
    token_hash VARCHAR(64) NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ,
    used_at TIMESTAMPTZ,
    decision VARCHAR(32),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS sign_links_checkin_idx ON sign_links(check_in_id)`,
  `CREATE INDEX IF NOT EXISTS sign_links_yard_idx ON sign_links(yard_id)`,
  `CREATE TABLE IF NOT EXISTS audit_events (
    id VARCHAR(64) PRIMARY KEY,
    yard_id VARCHAR(64) NOT NULL REFERENCES yards(id) ON DELETE CASCADE,
    check_in_id VARCHAR(64) NOT NULL REFERENCES return_check_ins(id) ON DELETE CASCADE,
    actor_user_id VARCHAR(64),
    actor_type VARCHAR(32) NOT NULL,
    event_type VARCHAR(64) NOT NULL,
    snapshot_hash VARCHAR(64),
    payload_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS audit_events_checkin_idx ON audit_events(check_in_id)`,
  `CREATE INDEX IF NOT EXISTS audit_events_yard_idx ON audit_events(yard_id)`,
];

export async function ensureSchemaInitialized(): Promise<void> {
  if (schemaInitPromise) {
    return schemaInitPromise;
  }

  schemaInitPromise = (async () => {
    const db = getDb();
    for (const statement of SCHEMA_STATEMENTS) {
      await db.execute(sql.raw(statement));
    }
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

  const branding = getPublicBranding();

  const [createdYard] = await db
    .insert(yards)
    .values({
      id: DEFAULT_YARD_PROFILE.id,
      name: branding.clientName,
      slug: DEFAULT_YARD_PROFILE.slug,
      logoUrl: DEFAULT_YARD_PROFILE.logoUrl || null,
      phone: branding.supportPhone,
      email: branding.supportEmail,
      address: branding.yardAddress,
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
