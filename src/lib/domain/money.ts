export function toCents(dollars: number | string): number {
  const num = typeof dollars === 'string' ? Number.parseFloat(dollars) : dollars;
  if (!Number.isFinite(num)) {
    throw new Error(`Invalid dollar amount: ${String(dollars)}`);
  }
  return Math.round(num * 100);
}

export function fromCents(cents: number): number {
  return Math.round(cents) / 100;
}

export function sumCents(values: readonly number[]): number {
  return values.reduce((acc, v) => acc + Math.round(v), 0);
}

export function formatCents(cents: number): string {
  const rounded = Math.round(cents);
  const sign = rounded < 0 ? '-' : '';
  const abs = Math.abs(rounded);
  return `${sign}$${(abs / 100).toFixed(2)}`;
}
