import {
  pgTable,
  varchar,
  text,
  numeric,
  boolean,
  integer,
  timestamp,
  jsonb,
  uniqueIndex,
  index,
} from 'drizzle-orm/pg-core';
import type { DamageAnnotation, InspectionPhoto } from '@/lib/types';

export const yards = pgTable('yards', {
  id: varchar('id', { length: 64 }).primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  slug: varchar('slug', { length: 128 }).notNull().unique(),
  logoUrl: text('logo_url'),
  phone: varchar('phone', { length: 64 }).notNull(),
  email: varchar('email', { length: 255 }).notNull(),
  address: text('address').notNull(),
  dieselPricePerGallon: numeric('diesel_price_per_gallon', { precision: 6, scale: 2 })
    .notNull()
    .default('7.50'),
  unleadedPricePerGallon: numeric('unleaded_price_per_gallon', { precision: 6, scale: 2 })
    .notNull()
    .default('5.50'),
  defaultOvertimeHourlyRate: numeric('default_overtime_hourly_rate', { precision: 6, scale: 2 })
    .notNull()
    .default('65.00'),
  returnDisclaimer: text('return_disclaimer').notNull(),
  techPin: varchar('tech_pin', { length: 128 }).notNull().default('4420'),
  managerPin: varchar('manager_pin', { length: 128 }).notNull().default('9900'),
  pilotModeEnabled: boolean('pilot_mode_enabled').notNull().default(false),
  isDemo: boolean('is_demo').notNull().default(false),
  expiresAt: timestamp('expires_at', { withTimezone: true }),
  lastDemoResetAt: timestamp('last_demo_reset_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const equipmentAssets = pgTable('equipment_assets', {
  id: varchar('id', { length: 64 }).primaryKey(),
  yardId: varchar('yard_id', { length: 64 })
    .notNull()
    .references(() => yards.id, { onDelete: 'cascade' }),
  unitNumber: varchar('unit_number', { length: 64 }).notNull(),
  serialNumber: varchar('serial_number', { length: 128 }).notNull(),
  name: varchar('name', { length: 255 }).notNull(),
  model: varchar('model', { length: 128 }).notNull(),
  make: varchar('make', { length: 128 }).notNull(),
  category: varchar('category', { length: 64 }).notNull(),
  fuelTankCapacityGallons: numeric('fuel_tank_capacity_gallons', { precision: 6, scale: 2 }).notNull(),
  fuelType: varchar('fuel_type', { length: 32 }).notNull().default('diesel'),
  fuelPricePerGallon: numeric('fuel_price_per_gallon', { precision: 6, scale: 2 }).notNull(),
  hourRateOvertime: numeric('hour_rate_overtime', { precision: 6, scale: 2 }).notNull(),
  standardDailyHours: integer('standard_daily_hours').notNull().default(8),
  previewImage: text('preview_image').notNull(),
  yardLocation: varchar('yard_location', { length: 128 }).notNull(),
  currentMeterHours: numeric('current_meter_hours', { precision: 8, scale: 1 }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const rentalContracts = pgTable('rental_contracts', {
  id: varchar('id', { length: 64 }).primaryKey(),
  yardId: varchar('yard_id', { length: 64 })
    .notNull()
    .references(() => yards.id, { onDelete: 'cascade' }),
  equipmentId: varchar('equipment_id', { length: 64 })
    .notNull()
    .references(() => equipmentAssets.id, { onDelete: 'restrict' }),
  contractNumber: varchar('contract_number', { length: 64 }).notNull().unique(),
  customerName: varchar('customer_name', { length: 255 }).notNull(),
  company: varchar('company', { length: 255 }).notNull(),
  phone: varchar('phone', { length: 64 }).notNull(),
  email: varchar('email', { length: 255 }).notNull(),
  checkoutDate: varchar('checkout_date', { length: 32 }).notNull(),
  dueDate: varchar('due_date', { length: 32 }).notNull(),
  returnDate: varchar('return_date', { length: 64 }),
  outgoingMeterHours: numeric('outgoing_meter_hours', { precision: 8, scale: 1 }).notNull(),
  maxContractHours: numeric('max_contract_hours', { precision: 8, scale: 1 }).notNull(),
  outgoingFuelPercent: integer('outgoing_fuel_percent').notNull().default(100),
  outgoingNotes: text('outgoing_notes').notNull().default(''),
  status: varchar('status', { length: 32 }).notNull().default('at_gate_pending'),
  checkInId: varchar('check_in_id', { length: 64 }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const returnCheckIns = pgTable('return_check_ins', {
  id: varchar('id', { length: 64 }).primaryKey(),
  yardId: varchar('yard_id', { length: 64 })
    .notNull()
    .references(() => yards.id, { onDelete: 'cascade' }),
  contractId: varchar('contract_id', { length: 64 })
    .notNull()
    .references(() => rentalContracts.id, { onDelete: 'restrict' }),
  equipmentId: varchar('equipment_id', { length: 64 })
    .notNull()
    .references(() => equipmentAssets.id, { onDelete: 'restrict' }),
  timestamp: varchar('timestamp', { length: 64 }).notNull(),
  techName: varchar('tech_name', { length: 255 }).notNull(),
  returnMeterHours: numeric('return_meter_hours', { precision: 8, scale: 1 }).notNull(),
  returnFuelPercent: numeric('return_fuel_percent', { precision: 5, scale: 1 }).notNull(),
  calculatedFuelDeficitGallons: numeric('calculated_fuel_deficit_gallons', {
    precision: 6,
    scale: 2,
  }).notNull(),
  calculatedFuelCost: numeric('calculated_fuel_cost', { precision: 8, scale: 2 }).notNull(),
  calculatedHourOverage: numeric('calculated_hour_overage', { precision: 6, scale: 1 }).notNull(),
  calculatedHourCost: numeric('calculated_hour_cost', { precision: 8, scale: 2 }).notNull(),
  damageNotes: text('damage_notes').notNull().default(''),
  damageTotalCost: numeric('damage_total_cost', { precision: 8, scale: 2 })
    .notNull()
    .default('0.00'),
  photosJson: jsonb('photos_json').$type<InspectionPhoto[]>().notNull().default([]),
  damageAnnotationsJson: jsonb('damage_annotations_json')
    .$type<DamageAnnotation[]>()
    .notNull()
    .default([]),
  customerSignature: text('customer_signature'),
  signedAt: varchar('signed_at', { length: 64 }),
  signedBy: varchar('signed_by', { length: 255 }),
  approvalMethod: varchar('approval_method', { length: 64 }).notNull(),
  status: varchar('status', { length: 32 }).notNull().default('draft'),
  accessToken: varchar('access_token', { length: 64 }).notNull().unique(),
  isLocked: boolean('is_locked').notNull().default(false),
  lockedAt: varchar('locked_at', { length: 64 }),
  auditHash: varchar('audit_hash', { length: 64 }),
  reconciledInErp: boolean('reconciled_in_erp').notNull().default(false),
  reconciledInErpAt: varchar('reconciled_in_erp_at', { length: 64 }),
  reconciledBy: varchar('reconciled_by', { length: 255 }),
  erpReferenceNumber: varchar('erp_reference_number', { length: 128 }),
  // Spec 002: integer-cent totals, rate snapshot, revision lineage, and canonical hash
  fuelCents: integer('fuel_cents').notNull().default(0),
  hourCents: integer('hour_cents').notNull().default(0),
  damageCents: integer('damage_cents').notNull().default(0),
  totalCents: integer('total_cents').notNull().default(0),
  rateSnapshot: jsonb('rate_snapshot').$type<Record<string, unknown>>(),
  snapshotHash: varchar('snapshot_hash', { length: 64 }),
  revisionOfId: varchar('revision_of_id', { length: 64 }),
  revisionNumber: integer('revision_number').notNull().default(1),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const users = pgTable('users', {
  id: varchar('id', { length: 64 }).primaryKey(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  displayName: varchar('display_name', { length: 255 }).notNull(),
  passwordHash: text('password_hash').notNull(),
  pinHash: text('pin_hash'),
  failedPinAttempts: integer('failed_pin_attempts').notNull().default(0),
  pinLockedUntil: timestamp('pin_locked_until', { withTimezone: true }),
  disabledAt: timestamp('disabled_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const memberships = pgTable(
  'memberships',
  {
    id: varchar('id', { length: 64 }).primaryKey(),
    userId: varchar('user_id', { length: 64 })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    yardId: varchar('yard_id', { length: 64 })
      .notNull()
      .references(() => yards.id, { onDelete: 'cascade' }),
    role: varchar('role', { length: 32 }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('memberships_user_yard_idx').on(t.userId, t.yardId),
    index('memberships_yard_idx').on(t.yardId),
  ]
);

export const sessions = pgTable(
  'sessions',
  {
    id: varchar('id', { length: 64 }).primaryKey(),
    tokenHash: varchar('token_hash', { length: 64 }).notNull().unique(),
    userId: varchar('user_id', { length: 64 })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    yardId: varchar('yard_id', { length: 64 })
      .notNull()
      .references(() => yards.id, { onDelete: 'cascade' }),
    role: varchar('role', { length: 32 }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    lastSeenAt: timestamp('last_seen_at', { withTimezone: true }).notNull().defaultNow(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
  },
  (t) => [
    index('sessions_user_idx').on(t.userId),
    index('sessions_yard_idx').on(t.yardId),
  ]
);

export const photos = pgTable(
  'photos',
  {
    id: varchar('id', { length: 64 }).primaryKey(),
    yardId: varchar('yard_id', { length: 64 })
      .notNull()
      .references(() => yards.id, { onDelete: 'cascade' }),
    checkInId: varchar('check_in_id', { length: 64 })
      .notNull()
      .references(() => returnCheckIns.id, { onDelete: 'cascade' }),
    viewAngle: varchar('view_angle', { length: 32 }).notNull(),
    storageKey: text('storage_key').notNull().unique(),
    contentType: varchar('content_type', { length: 64 }).notNull(),
    byteSize: integer('byte_size').notNull(),
    sha256: varchar('sha256', { length: 64 }).notNull(),
    uploadedByUserId: varchar('uploaded_by_user_id', { length: 64 }),
    capturedAt: timestamp('captured_at', { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('photos_checkin_idx').on(t.checkInId),
    index('photos_yard_idx').on(t.yardId),
  ]
);

export const damageItems = pgTable(
  'damage_items',
  {
    id: varchar('id', { length: 64 }).primaryKey(),
    yardId: varchar('yard_id', { length: 64 })
      .notNull()
      .references(() => yards.id, { onDelete: 'cascade' }),
    checkInId: varchar('check_in_id', { length: 64 })
      .notNull()
      .references(() => returnCheckIns.id, { onDelete: 'cascade' }),
    photoId: varchar('photo_id', { length: 64 }).references(() => photos.id, {
      onDelete: 'set null',
    }),
    viewAngle: varchar('view_angle', { length: 32 }).notNull(),
    xPercent: integer('x_percent').notNull(),
    yPercent: integer('y_percent').notNull(),
    severity: varchar('severity', { length: 32 }).notNull(),
    title: varchar('title', { length: 200 }).notNull(),
    notes: text('notes').notNull().default(''),
    estimatedCostCents: integer('estimated_cost_cents').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('damage_items_checkin_idx').on(t.checkInId)]
);

export const signLinks = pgTable(
  'sign_links',
  {
    id: varchar('id', { length: 64 }).primaryKey(),
    yardId: varchar('yard_id', { length: 64 })
      .notNull()
      .references(() => yards.id, { onDelete: 'cascade' }),
    checkInId: varchar('check_in_id', { length: 64 })
      .notNull()
      .references(() => returnCheckIns.id, { onDelete: 'cascade' }),
    tokenHash: varchar('token_hash', { length: 64 }).notNull().unique(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    usedAt: timestamp('used_at', { withTimezone: true }),
    decision: varchar('decision', { length: 32 }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('sign_links_checkin_idx').on(t.checkInId),
    index('sign_links_yard_idx').on(t.yardId),
  ]
);

export const auditEvents = pgTable(
  'audit_events',
  {
    id: varchar('id', { length: 64 }).primaryKey(),
    yardId: varchar('yard_id', { length: 64 })
      .notNull()
      .references(() => yards.id, { onDelete: 'cascade' }),
    checkInId: varchar('check_in_id', { length: 64 })
      .notNull()
      .references(() => returnCheckIns.id, { onDelete: 'cascade' }),
    actorUserId: varchar('actor_user_id', { length: 64 }),
    actorType: varchar('actor_type', { length: 32 }).notNull(),
    eventType: varchar('event_type', { length: 64 }).notNull(),
    snapshotHash: varchar('snapshot_hash', { length: 64 }),
    payloadJson: jsonb('payload_json').$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('audit_events_checkin_idx').on(t.checkInId),
    index('audit_events_yard_idx').on(t.yardId),
  ]
);
