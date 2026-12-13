import { readFileSync } from 'node:fs';
import { getDb } from '@/db';
import { equipmentAssets } from '@/db/schema';

function argValue(flag: string): string | undefined {
  const idx = process.argv.indexOf(flag);
  return idx === -1 ? undefined : process.argv[idx + 1];
}

async function main() {
  const yardId = argValue('--yard');
  const csvPath = argValue('--csv');
  if (!yardId || !csvPath) {
    console.error('Usage: bun run scripts/import-equipment.ts -- --yard <yard-id> --csv <file.csv>');
    process.exit(1);
  }
  const lines = readFileSync(csvPath, 'utf8')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const headers = lines[0].split(',').map((h) => h.trim());
  const db = getDb();
  let count = 0;
  for (const line of lines.slice(1)) {
    const cols = line.split(',').map((c) => c.trim());
    const row: Record<string, string> = {};
    headers.forEach((h, i) => {
      row[h] = cols[i] ?? '';
    });
    await db
      .insert(equipmentAssets)
      .values({
        id: row.id,
        yardId,
        unitNumber: row.unit_number,
        serialNumber: row.serial_number,
        name: row.name,
        model: row.model,
        make: row.make,
        category: row.category,
        fuelTankCapacityGallons: row.fuel_tank_capacity_gallons,
        fuelType: row.fuel_type || 'diesel',
        fuelPricePerGallon: row.fuel_price_per_gallon,
        hourRateOvertime: row.hour_rate_overtime,
        standardDailyHours: Number.parseInt(row.standard_daily_hours || '8', 10),
        previewImage: '/images/equipment-placeholder.png',
        yardLocation: row.yard_location,
        currentMeterHours: row.current_meter_hours,
      })
      .onConflictDoNothing();
    count++;
  }
  console.log(`Imported ${count} equipment items into yard ${yardId}.`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
