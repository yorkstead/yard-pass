import crypto from 'node:crypto';
import { and, eq, lt, sql } from 'drizzle-orm';
import { getDb } from './index';
import {
  equipmentAssets,
  rentalContracts,
  returnCheckIns,
  yards,
} from './schema';
import {
  INITIAL_CHECKINS,
  INITIAL_CONTRACTS,
  INITIAL_EQUIPMENT,
} from '@/lib/sample-data';
import { DEFAULT_YARD_PROFILE } from '@/lib/yard-store';

const DEMO_TTL_HOURS = 24;
const DEMO_YARD_LIMIT = 500;
const EXPIRED_PURGE_LIMIT = 25;

function suffix(): string {
  return crypto.randomBytes(8).toString('hex');
}

function demoIds(seedSuffix: string) {
  const prefix = seedSuffix.slice(0, 8);
  return {
    equipment: (id: string) => `eq-${prefix}-${id}`.slice(0, 64),
    contract: (id: string) => `rc-${prefix}-${id}`.slice(0, 64),
    checkIn: (id: string) => `chk-${prefix}-${id}`.slice(0, 64),
    contractNumber: (number: string) => `${number}-D${prefix}`.slice(0, 64),
    accessToken: () => crypto.randomBytes(24).toString('hex'),
  };
}

type DemoTransaction = Parameters<Parameters<ReturnType<typeof getDb>['transaction']>[0]>[0];

async function cloneSeedData(
  tx: DemoTransaction,
  seedSuffix: string,
  expiresAt: Date,
  lastDemoResetAt: Date | null
): Promise<string> {
  const yardId = `demo-${seedSuffix}`;
  const ids = demoIds(seedSuffix);

  await tx.insert(yards).values({
    ...DEFAULT_YARD_PROFILE,
    id: yardId,
    name: 'Example Yard Rentals (Demo)',
    slug: `example-yard-demo-${seedSuffix}`,
    phone: '303-555-0100',
    email: 'counter@example.com',
    address: '9876 W Colfax Ave, Lakewood, CO 80215',
    techPin: '4420',
    managerPin: '9900',
    pilotModeEnabled: false,
    isDemo: true,
    expiresAt,
    lastDemoResetAt,
  });

  for (const equipment of INITIAL_EQUIPMENT) {
    await tx.insert(equipmentAssets).values({
      ...equipment,
      id: ids.equipment(equipment.id),
      yardId,
      fuelTankCapacityGallons: equipment.fuelTankCapacityGallons.toFixed(2),
      fuelPricePerGallon: equipment.fuelPricePerGallon.toFixed(2),
      hourRateOvertime: equipment.hourRateOvertime.toFixed(2),
      currentMeterHours: equipment.currentMeterHours.toFixed(1),
    });
  }

  for (const contract of INITIAL_CONTRACTS) {
    await tx.insert(rentalContracts).values({
      ...contract,
      id: ids.contract(contract.id),
      yardId,
      equipmentId: ids.equipment(contract.equipmentId),
      contractNumber: ids.contractNumber(contract.contractNumber),
      outgoingMeterHours: contract.outgoingMeterHours.toFixed(1),
      maxContractHours: contract.maxContractHours.toFixed(1),
      returnDate: contract.returnDate ?? null,
      checkInId: contract.checkInId
        ? ids.checkIn(contract.checkInId)
        : null,
    });
  }

  for (const checkIn of INITIAL_CHECKINS) {
    await tx.insert(returnCheckIns).values({
      ...checkIn,
      id: ids.checkIn(checkIn.id),
      yardId,
      contractId: ids.contract(checkIn.contractId),
      equipmentId: ids.equipment(checkIn.equipmentId),
      accessToken: ids.accessToken(),
      returnMeterHours: checkIn.returnMeterHours.toFixed(1),
      returnFuelPercent: checkIn.returnFuelPercent.toFixed(1),
      calculatedFuelDeficitGallons: checkIn.calculatedFuelDeficitGallons.toFixed(2),
      calculatedFuelCost: checkIn.calculatedFuelCost.toFixed(2),
      calculatedHourOverage: checkIn.calculatedHourOverage.toFixed(1),
      calculatedHourCost: checkIn.calculatedHourCost.toFixed(2),
      damageTotalCost: checkIn.damageTotalCost.toFixed(2),
      photosJson: checkIn.photos,
      damageAnnotationsJson: checkIn.damageAnnotations,
    });
  }

  return yardId;
}

export async function createDemoYard(): Promise<string> {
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

    return cloneSeedData(tx, seedSuffix, expiresAt, null);
  });
}

export async function findActiveDemoYard(yardId: string) {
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

async function deleteDemoYardInTransaction(tx: DemoTransaction, yardId: string) {
  await tx.delete(returnCheckIns).where(eq(returnCheckIns.yardId, yardId));
  await tx.delete(rentalContracts).where(eq(rentalContracts.yardId, yardId));
  await tx.delete(equipmentAssets).where(eq(equipmentAssets.yardId, yardId));
  await tx
    .delete(yards)
    .where(and(eq(yards.id, yardId), eq(yards.isDemo, true)));
}

export async function purgeExpiredDemoYards(): Promise<number> {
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

export async function resetDemoYard(yardId: string): Promise<string> {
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
      Date.now() - existing.lastDemoResetAt.getTime() < 10_000
    ) {
      throw new Error('RESET_COOLDOWN');
    }

    const freshYardId = await cloneSeedData(
      tx,
      seedSuffix,
      new Date(Date.now() + DEMO_TTL_HOURS * 60 * 60 * 1000),
      new Date()
    );
    await deleteDemoYardInTransaction(tx, yardId);
    return freshYardId;
  });
}
