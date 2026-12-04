import { describe, expect, test } from 'bun:test';
import {
  calculateFuelCost,
  calculateFuelDeficit,
  calculateHourCost,
  calculateHourOverage,
} from '../lib/sample-data';

describe('fuel', () => {
  test('a full tank costs nothing', () => {
    expect(calculateFuelDeficit(13.7, 100)).toBe(0);
    expect(calculateFuelCost(13.7, 100, 7.5)).toBe(0);
  });

  test('an empty tank is billed in full', () => {
    expect(calculateFuelDeficit(13.7, 0)).toBe(13.7);
    expect(calculateFuelCost(13.7, 0, 7.5)).toBe(102.75);
  });

  test('deficit is measured from the checkout level', () => {
    expect(calculateFuelDeficit(30, 50, 75)).toBe(7.5);
    expect(calculateFuelCost(30, 50, 7.5, 75)).toBe(56.25);
  });

  test('returning with more fuel gives no credit', () => {
    expect(calculateFuelDeficit(30, 90, 75)).toBe(0);
  });

  test('levels outside 0 to 100 are clamped', () => {
    expect(calculateFuelDeficit(30, 120)).toBe(0);
    expect(calculateFuelDeficit(30, -20)).toBe(30);
    expect(calculateFuelDeficit(30, 50, 140)).toBe(15);
  });

  test('gallons are rounded to two places before pricing', () => {
    expect(calculateFuelDeficit(13.7, 37.5)).toBe(8.56);
    expect(calculateFuelCost(13.7, 37.5, 7.5)).toBe(64.2);
  });
});

describe('hours', () => {
  test('use within the allowance has no overage', () => {
    expect(calculateHourOverage(100, 124, 24)).toBe(0);
  });

  test('use beyond the allowance is billed', () => {
    expect(calculateHourOverage(828.2, 856.7, 24)).toBe(4.5);
    expect(calculateHourCost(4.5, 65)).toBe(292.5);
  });

  test('a return meter below checkout counts as zero hours', () => {
    expect(calculateHourOverage(100, 90, 8)).toBe(0);
  });
});
