/**
 * Money helpers. Every amount in YardPass is an integer number of cents.
 * Floats never hold money; they are converted at the edge and rounded once.
 */

export function dollarsToCents(dollars: number): number {
  if (!Number.isFinite(dollars)) return 0;
  return Math.round(dollars * 100);
}

export function centsToDollars(cents: number): number {
  return Math.round(cents) / 100;
}

export function formatCents(cents: number, currency = 'USD'): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(centsToDollars(cents));
}

/** Sum of integer cents. Keeps the total an integer. */
export function sumCents(values: number[]): number {
  return values.reduce((total, value) => total + Math.round(value), 0);
}
