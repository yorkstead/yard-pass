import { describe, expect, test } from 'bun:test';
import { centsToDollars, dollarsToCents, formatCents, sumCents } from '../lib/domain/money';

describe('money', () => {
  test('dollars convert to integer cents', () => {
    expect(dollarsToCents(12.34)).toBe(1234);
    expect(dollarsToCents(0.1 + 0.2)).toBe(30);
    expect(dollarsToCents(Number.NaN)).toBe(0);
  });

  test('cents convert back to dollars', () => {
    expect(centsToDollars(1234)).toBe(12.34);
    expect(centsToDollars(0)).toBe(0);
  });

  test('summing keeps cents whole', () => {
    expect(sumCents([1250, 750, 0])).toBe(2000);
    expect(sumCents([10.4, 20.6])).toBe(31);
  });

  test('amounts render as currency', () => {
    expect(formatCents(48170)).toBe('$481.70');
    expect(formatCents(0)).toBe('$0.00');
  });
});
