import { describe, expect, test } from 'bun:test';
import { formatCents, fromCents, sumCents, toCents } from '@/lib/domain/money';

describe('Spec 002 integer-cent money', () => {
  test('converts dollars to integer cents and formats cleanly', () => {
    expect(toCents(19.99)).toBe(1999);
    expect(toCents('125.50')).toBe(12550);
    expect(fromCents(1999)).toBe(19.99);
    expect(sumCents([100, 250, 50])).toBe(400);
    expect(formatCents(12550)).toBe('$125.50');
    expect(formatCents(-450)).toBe('-$4.50');
  });

  test('rejects non-finite inputs', () => {
    expect(() => toCents('abc')).toThrow();
    expect(() => toCents(Number.NaN)).toThrow();
  });
});
