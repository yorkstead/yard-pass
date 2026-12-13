import { and, eq } from 'drizzle-orm';
import { getDb } from '@/db';
import {
  auditEvents,
  damageItems,
  equipmentAssets,
  photos,
  rentalContracts,
  returnCheckIns,
  signLinks,
} from '@/db/schema';

export function scopedYardId(session: { yardId: string }): string {
  return session.yardId;
}

export async function getScopedCheckIn(checkInId: string, yardId: string) {
  const db = getDb();
  const rows = await db
    .select()
    .from(returnCheckIns)
    .where(and(eq(returnCheckIns.id, checkInId), eq(returnCheckIns.yardId, yardId)))
    .limit(1);
  return rows[0] ?? null;
}

export async function getScopedContract(contractId: string, yardId: string) {
  const db = getDb();
  const rows = await db
    .select()
    .from(rentalContracts)
    .where(and(eq(rentalContracts.id, contractId), eq(rentalContracts.yardId, yardId)))
    .limit(1);
  return rows[0] ?? null;
}

export async function getScopedEquipment(equipmentId: string, yardId: string) {
  const db = getDb();
  const rows = await db
    .select()
    .from(equipmentAssets)
    .where(and(eq(equipmentAssets.id, equipmentId), eq(equipmentAssets.yardId, yardId)))
    .limit(1);
  return rows[0] ?? null;
}

export async function listScopedCheckInPhotos(checkInId: string, yardId: string) {
  const db = getDb();
  return db
    .select()
    .from(photos)
    .where(and(eq(photos.checkInId, checkInId), eq(photos.yardId, yardId)));
}

export async function listScopedCheckInDamageItems(checkInId: string, yardId: string) {
  const db = getDb();
  return db
    .select()
    .from(damageItems)
    .where(and(eq(damageItems.checkInId, checkInId), eq(damageItems.yardId, yardId)));
}

export async function listScopedSignLinks(checkInId: string, yardId: string) {
  const db = getDb();
  return db
    .select()
    .from(signLinks)
    .where(and(eq(signLinks.checkInId, checkInId), eq(signLinks.yardId, yardId)));
}

export async function listScopedAuditEvents(checkInId: string, yardId: string) {
  const db = getDb();
  return db
    .select()
    .from(auditEvents)
    .where(and(eq(auditEvents.checkInId, checkInId), eq(auditEvents.yardId, yardId)));
}
