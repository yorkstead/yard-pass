import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { eq } from 'drizzle-orm';
import { getDb } from '@/db';
import {
  auditEvents,
  damageItems,
  equipmentAssets,
  photos,
  rentalContracts,
  returnCheckIns,
  yards,
} from '@/db/schema';

function argValue(flag: string): string | undefined {
  const idx = process.argv.indexOf(flag);
  return idx === -1 ? undefined : process.argv[idx + 1];
}

async function main() {
  const yardId = argValue('--yard');
  const outDir = argValue('--out') || `./exports/${yardId || 'yard'}`;
  if (!yardId) {
    console.error('Usage: bun run export -- --yard <yard-id> [--out ./exports/<yard-id>]');
    process.exit(1);
  }
  mkdirSync(outDir, { recursive: true });
  const db = getDb();

  const [yard] = await db
    .select({
      id: yards.id,
      name: yards.name,
      slug: yards.slug,
      phone: yards.phone,
      email: yards.email,
      address: yards.address,
      dieselPricePerGallon: yards.dieselPricePerGallon,
      unleadedPricePerGallon: yards.unleadedPricePerGallon,
      defaultOvertimeHourlyRate: yards.defaultOvertimeHourlyRate,
      returnDisclaimer: yards.returnDisclaimer,
      createdAt: yards.createdAt,
    })
    .from(yards)
    .where(eq(yards.id, yardId))
    .limit(1);

  if (!yard) throw new Error(`Yard not found: ${yardId}`);

  const data = {
    yard,
    equipment: await db.select().from(equipmentAssets).where(eq(equipmentAssets.yardId, yardId)),
    contracts: await db.select().from(rentalContracts).where(eq(rentalContracts.yardId, yardId)),
    checkIns: await db.select().from(returnCheckIns).where(eq(returnCheckIns.yardId, yardId)),
    photos: await db.select().from(photos).where(eq(photos.yardId, yardId)),
    damageItems: await db.select().from(damageItems).where(eq(damageItems.yardId, yardId)),
    auditEvents: await db.select().from(auditEvents).where(eq(auditEvents.yardId, yardId)),
  };

  writeFileSync(join(outDir, 'yard-export.json'), `${JSON.stringify(data, null, 2)}\n`, 'utf8');
  console.log(`Exported yard ${yardId} to ${outDir}/yard-export.json`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
