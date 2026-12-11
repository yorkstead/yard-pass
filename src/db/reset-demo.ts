import crypto from 'node:crypto';
import { and, eq, lt, sql } from 'drizzle-orm';
import { getPublicBranding, getRuntimeConfig } from '@/config/runtime';
import {
  INITIAL_CHECKINS,
  INITIAL_CONTRACTS,
  INITIAL_EQUIPMENT,
} from '@/lib/sample-data';
import { DEFAULT_YARD_PROFILE } from '@/lib/yard-store';
import { getDb, type YardPassDb } from './index';
import {
  equipmentAssets,
  rentalContracts,
  returnCheckIns,
  yards,
} from './schema';
import { ensureSchemaInitialized } from './seed';

export const SHARED_DEMO_YARD_ID = 'demo-shared-yard';
const DEMO_TTL_HOURS = 24;
const DEMO_YARD_LIMIT = 500;
const EXPIRED_PURGE_LIMIT = 25;
const RESET_COOLDOWN_MS = 10_000;

export class DemoModeDisabledError extends Error {
  constructor(message = 'Demo reset and seeding are disabled outside demo modes.') {
    super(message);
    this.name = 'DemoModeDisabledError';
  }
}

export function assertDemoModeEnabled(): void {
  const config = getRuntimeConfig();
  if (!config.isDemoMode) {
    throw new DemoModeDisabledError();
  }
}

function suffix(): string {
  return crypto.randomBytes(8).toString('hex');
}

export function buildDemoIds(seedSuffix: string) {
  const prefix = seedSuffix.slice(0, 8);
  return {
    yard: `demo-${seedSuffix}`,
    equipment: (id: string) => `eq-${prefix}-${id}`.slice(0, 64),
    contract: (id: string) => `rc-${prefix}-${id}`.slice(0, 64),
    checkIn: (id: string) => `chk-${prefix}-${id}`.slice(0, 64),
    contractNumber: (number: string) => `${number}-D${prefix}`.slice(0, 64),
    accessToken: () => crypto.randomBytes(24).toString('hex'),
  };
}

type DemoTransaction = Parameters<Parameters<YardPassDb['transaction']>[0]>[0];

function buildDemoYardValues(
  yardId: string,
  slug: string,
  expiresAt: Date | null,
  lastDemoResetAt: Date | null
) {
  const branding = getPublicBranding();
  return {
    id: yardId,
    name: branding.clientName,
    slug,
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
    pilotModeEnabled: false,
    isDemo: true,
    expiresAt,
    lastDemoResetAt,
  };
}

async function seedDemoChildren(
  tx: DemoTransaction,
  yardId: string,
  ids: {
    equipment: (id: string) => string;
    contract: (id: string) => string;
    checkIn: (id: string) => string;
    contractNumber: (number: string) => string;
    accessToken: () => string;
  }
): Promise<void> {
  for (const equipment of INITIAL_EQUIPMENT) {
    await tx.insert(equipmentAssets).values({
      id: ids.equipment(equipment.id),
      yardId,
      unitNumber: equipment.unitNumber,
      serialNumber: equipment.serialNumber,
      name: equipment.name,
      model: equipment.model,
      make: equipment.make,
      category: equipment.category,
      fuelTankCapacityGallons: equipment.fuelTankCapacityGallons.toFixed(2),
      fuelType: equipment.fuelType,
      fuelPricePerGallon: equipment.fuelPricePerGallon.toFixed(2),
      hourRateOvertime: equipment.hourRateOvertime.toFixed(2),
      standardDailyHours: equipment.standardDailyHours,
      previewImage: equipment.previewImage,
      yardLocation: equipment.yardLocation,
      currentMeterHours: equipment.currentMeterHours.toFixed(1),
    });
  }

  for (const contract of INITIAL_CONTRACTS) {
    await tx.insert(rentalContracts).values({
      id: ids.contract(contract.id),
      yardId,
      equipmentId: ids.equipment(contract.equipmentId),
      contractNumber: ids.contractNumber(contract.contractNumber),
      customerName: contract.customerName,
      company: contract.company,
      phone: contract.phone,
      email: contract.email,
      checkoutDate: contract.checkoutDate,
      dueDate: contract.dueDate,
      returnDate: contract.returnDate ?? null,
      outgoingMeterHours: contract.outgoingMeterHours.toFixed(1),
      maxContractHours: contract.maxContractHours.toFixed(1),
      outgoingFuelPercent: contract.outgoingFuelPercent,
      outgoingNotes: contract.outgoingNotes,
      status: contract.status,
      checkInId: contract.checkInId ? ids.checkIn(contract.checkInId) : null,
    });
  }

  for (const checkIn of INITIAL_CHECKINS) {
    await tx.insert(returnCheckIns).values({
      id: ids.checkIn(checkIn.id),
      yardId,
      contractId: ids.contract(checkIn.contractId),
      equipmentId: ids.equipment(checkIn.equipmentId),
      timestamp: checkIn.timestamp,
      techName: checkIn.techName,
      returnMeterHours: checkIn.returnMeterHours.toFixed(1),
      returnFuelPercent: checkIn.returnFuelPercent.toFixed(1),
      calculatedFuelDeficitGallons: checkIn.calculatedFuelDeficitGallons.toFixed(2),
      calculatedFuelCost: checkIn.calculatedFuelCost.toFixed(2),
      calculatedHourOverage: checkIn.calculatedHourOverage.toFixed(1),
      calculatedHourCost: checkIn.calculatedHourCost.toFixed(2),
      damageNotes: checkIn.damageNotes,
      damageTotalCost: checkIn.damageTotalCost.toFixed(2),
      photosJson: checkIn.photos,
      damageAnnotationsJson: checkIn.damageAnnotations,
      customerSignature: checkIn.customerSignature ?? null,
      signedAt: checkIn.signedAt ?? null,
      signedBy: checkIn.signedBy ?? null,
      approvalMethod: checkIn.approvalMethod,
      status: checkIn.status,
      accessToken: ids.accessToken(),
      isLocked: checkIn.isLocked,
      lockedAt: checkIn.lockedAt ?? null,
      auditHash: checkIn.auditHash ?? null,
      reconciledInErp: Boolean(checkIn.reconciledInErp),
      reconciledInErpAt: checkIn.reconciledInErpAt ?? null,
      reconciledBy: checkIn.reconciledBy ?? null,
      erpReferenceNumber: checkIn.erpReferenceNumber ?? null,
    });
  }
}

async function clonePerVisitorSeedData(
  tx: DemoTransaction,
  seedSuffix: string,
  expiresAt: Date,
  lastDemoResetAt: Date | null
): Promise<string> {
  const ids = buildDemoIds(seedSuffix);

  await tx
    .insert(yards)
    .values(
      buildDemoYardValues(
        ids.yard,
        `example-yard-demo-${seedSuffix}`,
        expiresAt,
        lastDemoResetAt
      )
    );

  await seedDemoChildren(tx, ids.yard, ids);
  return ids.yard;
}

async function deleteYardChildrenInTransaction(tx: DemoTransaction, yardId: string) {
  await tx.delete(returnCheckIns).where(eq(returnCheckIns.yardId, yardId));
  await tx.delete(rentalContracts).where(eq(rentalContracts.yardId, yardId));
  await tx.delete(equipmentAssets).where(eq(equipmentAssets.yardId, yardId));
}

async function deleteDemoYardInTransaction(tx: DemoTransaction, yardId: string) {
  await deleteYardChildrenInTransaction(tx, yardId);
  await tx
    .delete(yards)
    .where(and(eq(yards.id, yardId), eq(yards.isDemo, true)));
}

export async function createDemoYard(): Promise<string> {
  assertDemoModeEnabled();
  await ensureSchemaInitialized();

  const seedSuffix = suffix();
  const expiresAt = new Date(Date.now() + DEMO_TTL_HOURS * 60 * 60 * 1000);
  const db = getDb();

  return db.transaction(async (tx) => {
    const [{ count }] = await tx
      .select({ count: sql<number>`count(*)::int` })
      .from(yards)
      .where(and(eq(yards.isDemo, true), sql`${yards.expiresAt} > NOW()`));
    if (Number(count) >= DEMO_YARD_LIMIT) {
      throw new Error('DEMO_CAP_REACHED');
    }

    return clonePerVisitorSeedData(tx, seedSuffix, expiresAt, null);
  });
}

export async function findActiveDemoYard(yardId: string) {
  assertDemoModeEnabled();
  await ensureSchemaInitialized();
  const db = getDb();
  const [yard] = await db
    .select()
    .from(yards)
    .where(
      and(
        eq(yards.id, yardId),
        eq(yards.isDemo, true),
        sql`${yards.expiresAt} > NOW()`
      )
    )
    .limit(1);
  return yard ?? null;
}

export async function purgeExpiredDemoYards(): Promise<number> {
  assertDemoModeEnabled();
  await ensureSchemaInitialized();
  const db = getDb();
  const expired = await db
    .select({ id: yards.id })
    .from(yards)
    .where(and(eq(yards.isDemo, true), lt(yards.expiresAt, new Date())))
    .limit(EXPIRED_PURGE_LIMIT);

  for (const item of expired) {
    await db.transaction(async (tx) => {
      await deleteDemoYardInTransaction(tx, item.id);
    });
  }
  return expired.length;
}

export async function resetPerVisitorDemoYard(yardId: string): Promise<string> {
  assertDemoModeEnabled();
  await ensureSchemaInitialized();
  const seedSuffix = suffix();
  const db = getDb();

  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(yards)
      .where(and(eq(yards.id, yardId), eq(yards.isDemo, true)))
      .limit(1);

    if (!existing || !existing.expiresAt || existing.expiresAt.getTime() <= Date.now()) {
      throw new Error('DEMO_SESSION_EXPIRED');
    }

    if (
      existing.lastDemoResetAt &&
      Date.now() - existing.lastDemoResetAt.getTime() < RESET_COOLDOWN_MS
    ) {
      throw new Error('RESET_COOLDOWN');
    }

    const freshYardId = await clonePerVisitorSeedData(
      tx,
      seedSuffix,
      new Date(Date.now() + DEMO_TTL_HOURS * 60 * 60 * 1000),
      new Date()
    );
    await deleteDemoYardInTransaction(tx, yardId);
    return freshYardId;
  });
}

const SHARED_IDS = {
  equipment: (id: string) => `shared-${id}`.slice(0, 64),
  contract: (id: string) => `shared-${id}`.slice(0, 64),
  checkIn: (id: string) => `shared-${id}`.slice(0, 64),
  contractNumber: (number: string) => `${number}-DEMO`.slice(0, 64),
  accessToken: () => `yp_demo_${crypto.randomBytes(16).toString('hex')}`,
};

export async function ensureSharedDemoYard() {
  assertDemoModeEnabled();
  await ensureSchemaInitialized();

  const db = getDb();
  const [existing] = await db
    .select()
    .from(yards)
    .where(eq(yards.id, SHARED_DEMO_YARD_ID))
    .limit(1);

  if (existing) {
    return existing;
  }

  return db.transaction(async (tx) => {
    const [rechecked] = await tx
      .select()
      .from(yards)
      .where(eq(yards.id, SHARED_DEMO_YARD_ID))
      .limit(1);
    if (rechecked) {
      return rechecked;
    }

    const [created] = await tx
      .insert(yards)
      .values(buildDemoYardValues(SHARED_DEMO_YARD_ID, 'client-demo-yard', null, null))
      .returning();

    await seedDemoChildren(tx, SHARED_DEMO_YARD_ID, SHARED_IDS);
    return created;
  });
}

export async function resetSharedDemoYard(): Promise<string> {
  assertDemoModeEnabled();
  await ensureSchemaInitialized();

  const db = getDb();
  const now = new Date();

  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(yards)
      .where(eq(yards.id, SHARED_DEMO_YARD_ID))
      .limit(1);

    if (
      existing?.lastDemoResetAt &&
      Date.now() - existing.lastDemoResetAt.getTime() < RESET_COOLDOWN_MS
    ) {
      throw new Error('RESET_COOLDOWN');
    }

    if (existing) {
      await deleteYardChildrenInTransaction(tx, SHARED_DEMO_YARD_ID);
      const resetValues = buildDemoYardValues(
        SHARED_DEMO_YARD_ID,
        'client-demo-yard',
        null,
        now
      );
      await tx
        .update(yards)
        .set({
          name: resetValues.name,
          phone: resetValues.phone,
          email: resetValues.email,
          address: resetValues.address,
          dieselPricePerGallon: resetValues.dieselPricePerGallon,
          unleadedPricePerGallon: resetValues.unleadedPricePerGallon,
          defaultOvertimeHourlyRate: resetValues.defaultOvertimeHourlyRate,
          returnDisclaimer: resetValues.returnDisclaimer,
          techPin: resetValues.techPin,
          managerPin: resetValues.managerPin,
          pilotModeEnabled: false,
          isDemo: true,
          expiresAt: null,
          lastDemoResetAt: now,
        })
        .where(eq(yards.id, SHARED_DEMO_YARD_ID));
    } else {
      await tx
        .insert(yards)
        .values(buildDemoYardValues(SHARED_DEMO_YARD_ID, 'client-demo-yard', null, now));
    }

    await seedDemoChildren(tx, SHARED_DEMO_YARD_ID, SHARED_IDS);
    return SHARED_DEMO_YARD_ID;
  });
}
