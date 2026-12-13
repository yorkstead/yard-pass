import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

export const MIN_PASSWORD_LENGTH = 12;
export const MAX_PIN_FAILURES = 5;
export const PIN_LOCK_MS = 15 * 60 * 1000;

const SCRYPT_OPTIONS = { N: 16384, r: 8, p: 1 } as const;
const KEY_LENGTH = 64;

export function hashPassword(password: string): string {
  if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
    throw new Error(`Password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
  }
  const salt = randomBytes(16).toString('hex');
  const derived = scryptSync(password, salt, KEY_LENGTH, SCRYPT_OPTIONS).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  if (!password || !storedHash) return false;
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  let expectedBuf: Buffer;
  try {
    expectedBuf = Buffer.from(expectedHex, 'hex');
  } catch {
    return false;
  }
  if (expectedBuf.length !== KEY_LENGTH) return false;
  const derived = scryptSync(password, salt, KEY_LENGTH, SCRYPT_OPTIONS);
  return timingSafeEqual(derived, expectedBuf);
}

export function hashPin(pin: string): string {
  if (!/^\d{4,8}$/.test(pin)) {
    throw new Error('PIN must be 4 to 8 digits.');
  }
  const salt = randomBytes(16).toString('hex');
  const derived = scryptSync(pin, salt, KEY_LENGTH, SCRYPT_OPTIONS).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

export function verifyPin(pin: string, storedPinHash: string | null): boolean {
  if (!storedPinHash || !/^\d{4,8}$/.test(pin)) return false;
  return verifyPassword(pin, storedPinHash);
}

export function isPinLocked(lockedUntil: Date | null | undefined, now = new Date()): boolean {
  return Boolean(lockedUntil && lockedUntil.getTime() > now.getTime());
}

export function nextPinFailureState(
  failedAttempts: number,
  now = new Date()
): { failedPinAttempts: number; pinLockedUntil: Date | null; lockedNow: boolean } {
  const next = Math.max(0, failedAttempts) + 1;
  if (next >= MAX_PIN_FAILURES) {
    return {
      failedPinAttempts: next,
      pinLockedUntil: new Date(now.getTime() + PIN_LOCK_MS),
      lockedNow: true,
    };
  }
  return {
    failedPinAttempts: next,
    pinLockedUntil: null,
    lockedNow: false,
  };
}
