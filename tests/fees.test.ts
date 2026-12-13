import { describe, expect, test } from 'bun:test';
import {
  calculateFuelDeficitGallons,
  calculateSettlement,
  InvalidReadingError,
} from '@/lib/domain/fees';

describe('Spec 002 settlement calculations', () => {
  const rates = {
    fuelTankCapacityGallons: 20,
    fuelPriceCentsPerGallon: 650,
    hourRateCentsPerHour: 7500,
    checkoutFuelPercent: 75,
    maxContractHours: 8,
  };

  test('measures fuel deficit from checkoutFuelPercent (not assumed 100%) and gives no credit for extra fuel', () => {
    expect(calculateFuelDeficitGallons(20, 50, 75)).toBe(5);
    expect(calculateFuelDeficitGallons(20, 90, 75)).toBe(0);

    const res = calculateSettlement(
      rates,
      { checkoutMeterHours: 100, returnMeterHours: 110, returnFuelPercent: 50 },
      5000
    );
    expect(res.fuelDeficitGallons).toBe(5);
    expect(res.fuelCents).toBe(3250);
    expect(res.hourOverage).toBe(2);
    expect(res.hourCents).toBe(15000);
    expect(res.damageCents).toBe(5000);
    expect(res.totalCents).toBe(23250);
  });

  test('rejects return meter below checkout meter', () => {
    expect(() =>
      calculateSettlement(rates, {
        checkoutMeterHours: 100,
        returnMeterHours: 99.5,
        returnFuelPercent: 75,
      })
    ).toThrow(InvalidReadingError);
  });
});
