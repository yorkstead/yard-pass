/**
 * Server-side fee calculation.
 *
 * The client never sends an amount: it sends readings, and the server turns
 * them into money using the rates stored with the check-in.
 */

export interface FeeRates {
  /** Tank size in gallons. */
  fuelTankCapacityGallons: number;
  /** Fuel price in cents per gallon. */
  fuelPriceCentsPerGallon: number;
  /** Overtime rate in cents per hour. */
  hourRateCentsPerHour: number;
  /** Fuel level at checkout, percent. */
  checkoutFuelPercent: number;
  /** Hours included in the contract. */
  maxContractHours: number;
}

export interface FeeReadings {
  /** Meter at checkout. */
  checkoutMeterHours: number;
  /** Meter at return. */
  returnMeterHours: number;
  /** Fuel level at return, percent. */
  returnFuelPercent: number;
}

export interface FeeBreakdown {
  fuelDeficitGallons: number;
  fuelCents: number;
  hourOverage: number;
  hourCents: number;
  damageCents: number;
  totalCents: number;
}

export class InvalidReadingError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidReadingError';
  }
}

/** Fuel is billed from the contract's checkout level, not an assumed 100%. */
export function calculateFuelDeficitGallons(
  tankCapacityGallons: number,
  returnPercent: number,
  checkoutPercent: number
): number {
  const checkout = clampPercent(checkoutPercent);
  const returned = clampPercent(returnPercent);
  const deficitFraction = Math.max(0, (checkout - returned) / 100);
  return roundTo(tankCapacityGallons * deficitFraction, 2);
}

export function calculateFuelCents(
  tankCapacityGallons: number,
  returnPercent: number,
  priceCentsPerGallon: number,
  checkoutPercent: number
): number {
  const gallons = calculateFuelDeficitGallons(tankCapacityGallons, returnPercent, checkoutPercent);
  return Math.round(gallons * priceCentsPerGallon);
}

/** Hours used above the contracted allowance. */
export function calculateHourOverage(
  checkoutMeterHours: number,
  returnMeterHours: number,
  maxContractHours: number
): number {
  const hoursUsed = returnMeterHours - checkoutMeterHours;
  return roundTo(Math.max(0, hoursUsed - maxContractHours), 1);
}

export function calculateHourCents(hourOverage: number, rateCentsPerHour: number): number {
  return Math.round(hourOverage * rateCentsPerHour);
}

/**
 * Full closeout calculation.
 * Throws when a reading cannot be true, so a bad return never becomes a charge.
 */
export function calculateSettlement(
  rates: FeeRates,
  readings: FeeReadings,
  damageCents = 0
): FeeBreakdown {
  if (!Number.isFinite(readings.returnMeterHours)) {
    throw new InvalidReadingError('A return meter reading is required.');
  }
  if (readings.returnMeterHours < readings.checkoutMeterHours) {
    throw new InvalidReadingError(
      `Return meter (${readings.returnMeterHours}) is below the checkout meter (${readings.checkoutMeterHours}).`
    );
  }
  if (!Number.isFinite(readings.returnFuelPercent)) {
    throw new InvalidReadingError('A return fuel reading is required.');
  }

  const fuelDeficitGallons = calculateFuelDeficitGallons(
    rates.fuelTankCapacityGallons,
    readings.returnFuelPercent,
    rates.checkoutFuelPercent
  );
  const fuelCents = Math.round(fuelDeficitGallons * rates.fuelPriceCentsPerGallon);
  const hourOverage = calculateHourOverage(
    readings.checkoutMeterHours,
    readings.returnMeterHours,
    rates.maxContractHours
  );
  const hourCents = calculateHourCents(hourOverage, rates.hourRateCentsPerHour);

  return {
    fuelDeficitGallons,
    fuelCents,
    hourOverage,
    hourCents,
    damageCents: Math.round(damageCents),
    totalCents: fuelCents + hourCents + Math.round(damageCents),
  };
}

function clampPercent(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, value));
}

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}
