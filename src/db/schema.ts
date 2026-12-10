import {
  pgTable,
  varchar,
  text,
  numeric,
  boolean,
  integer,
  timestamp,
  jsonb,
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
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});
