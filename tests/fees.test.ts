import { describe, expect, test } from 'bun:test';
import {
  calculateFuelCents,
  calculateFuelDeficitGallons,
  calculateHourCents,
  calculateHourOverage,
  calculateSettlement,
  InvalidReadingError,
} from '../lib/domain/fees';

const RATES = {
  fuelTankCapacityGallons: 13.7,
  fuelPriceCentsPerGallon: 750,
  hourRateCentsPerHour: 6500,
  checkoutFuelPercent: 100,
  maxContractHours: 24,
};

describe('fuel deficit', () => {
  test('a full tank costs nothing', () => {
    expect(calculateFuelDeficitGallons(13.7, 100, 100)).toBe(0);
    expect(calculateFuelCents(13.7, 100, 750, 100)).toBe(0);
  });

  test('an empty tank is billed in full', () => {
    expect(calculateFuelDeficitGallons(13.7, 0, 100)).toBe(13.7);
    expect(calculateFuelCents(13.7, 0, 750, 100)).toBe(10275);
  });

  test('deficit is measured from the checkout level, not from full', () => {
    // Out at 75%, back at 50%: a quarter of the tank, not half.
    expect(calculateFuelDeficitGallons(30, 50, 75)).toBe(7.5);
    expect(calculateFuelCents(30, 50, 750, 75)).toBe(5625);
  });

  test('returning with more fuel gives no credit', () => {
    expect(calculateFuelDeficitGallons(30, 90, 75)).toBe(0);
    expect(calculateFuelCents(30, 90, 750, 75)).toBe(0);
  });

  test('levels outside 0 to 100 are clamped', () => {
    expect(calculateFuelDeficitGallons(30, 120, 100)).toBe(0);
    expect(calculateFuelDeficitGallons(30, -20, 100)).toBe(30);
    expect(calculateFuelDeficitGallons(30, 50, 140)).toBe(15);
  });

  test('gallons are rounded to two places before pricing', () => {
    expect(calculateFuelDeficitGallons(13.7, 37.5, 100)).toBe(8.56);
    expect(calculateFuelCents(13.7, 37.5, 750, 100)).toBe(6420);
  });
});

describe('hour overage', () => {
  test('use within the allowance has no overage', () => {
    expect(calculateHourOverage(100, 124, 24)).toBe(0);
    expect(calculateHourCents(0, 6500)).toBe(0);
  });

  test('use beyond the allowance is billed', () => {
    expect(calculateHourOverage(828.2, 856.7, 24)).toBe(4.5);
    expect(calculateHourCents(4.5, 6500)).toBe(29250);
  });
});

describe('settlement', () => {
  test('totals are integer cents', () => {
    const fees = calculateSettlement(
      RATES,
      { checkoutMeterHours: 828.2, returnMeterHours: 856.7, returnFuelPercent: 37.5 },
      12500
    );

    expect(fees.fuelCents).toBe(6420);
    expect(fees.hourCents).toBe(29250);
    expect(fees.damageCents).toBe(12500);
    expect(fees.totalCents).toBe(48170);
    expect(Number.isInteger(fees.totalCents)).toBe(true);
  });

  test('a return meter below checkout is rejected', () => {
    expect(() =>
      calculateSettlement(RATES, {
        checkoutMeterHours: 828.2,
        returnMeterHours: 800,
        returnFuelPercent: 50,
      })
    ).toThrow(InvalidReadingError);
  });

  test('a missing reading is rejected', () => {
    expect(() =>
      calculateSettlement(RATES, {
        checkoutMeterHours: 828.2,
        returnMeterHours: Number.NaN,
        returnFuelPercent: 50,
      })
    ).toThrow(InvalidReadingError);

    expect(() =>
      calculateSettlement(RATES, {
        checkoutMeterHours: 828.2,
        returnMeterHours: 828.2,
        returnFuelPercent: Number.NaN,
      })
    ).toThrow(InvalidReadingError);
  });

  test('a meter equal to checkout is allowed', () => {
    const fees = calculateSettlement(RATES, {
      checkoutMeterHours: 828.2,
      returnMeterHours: 828.2,
      returnFuelPercent: 100,
    });
    expect(fees.totalCents).toBe(0);
  });
});
