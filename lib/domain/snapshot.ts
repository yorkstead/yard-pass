import 'server-only';

import { createHash } from 'node:crypto';

export interface SnapshotInput {
  checkInId: string;
  readings: {
    returnMeterHours: number | null;
    returnFuelPercent: number | null;
  };
  money: {
    fuelCents: number;
    hourCents: number;
    damageCents: number;
    totalCents: number;
  };
  damageItems: Array<{
    viewAngle: string;
    xPercent: number;
    yPercent: number;
    severity: string;
    title: string;
    estimatedCostCents: number;
  }>;
  photos: Array<{ viewAngle: string; sha256: string }>;
}

/**
 * A stable hash of the record a customer signed.
 * Canonical key order keeps the hash reproducible.
 */
export function snapshotHash(input: SnapshotInput): string {
  const canonical = JSON.stringify({
    checkInId: input.checkInId,
    readings: {
      returnMeterHours: input.readings.returnMeterHours,
      returnFuelPercent: input.readings.returnFuelPercent,
    },
    money: {
      fuelCents: input.money.fuelCents,
      hourCents: input.money.hourCents,
      damageCents: input.money.damageCents,
      totalCents: input.money.totalCents,
    },
    damageItems: [...input.damageItems]
      .sort((a, b) => a.title.localeCompare(b.title))
      .map((item) => ({
        viewAngle: item.viewAngle,
        xPercent: item.xPercent,
        yPercent: item.yPercent,
        severity: item.severity,
        title: item.title,
        estimatedCostCents: item.estimatedCostCents,
      })),
    photos: [...input.photos]
      .sort((a, b) => a.viewAngle.localeCompare(b.viewAngle))
      .map((photo) => ({ viewAngle: photo.viewAngle, sha256: photo.sha256 })),
  });

  return createHash('sha256').update(canonical).digest('hex');
}
