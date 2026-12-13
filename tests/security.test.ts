import { describe, expect, test } from 'bun:test';
import {
  hashPassword,
  hashPin,
  isPinLocked,
  MAX_PIN_FAILURES,
  nextPinFailureState,
  verifyPassword,
  verifyPin,
} from '@/lib/auth/password';
import { isStaffSessionActive, STAFF_SESSION_IDLE_TTL_MS } from '@/lib/auth/session';
import { hashSignToken, newSignToken } from '@/lib/domain/tokens';
import { snapshotHash } from '@/lib/domain/snapshot';

describe('Spec 002 security, auth, tokens & snapshot hash', () => {
  test('scrypt password hashing enforces 12+ chars and random salts', () => {
    expect(() => hashPassword('short')).toThrow();
    const h1 = hashPassword('yardpass-owner-secret-12');
    const h2 = hashPassword('yardpass-owner-secret-12');
    expect(h1).not.toBe(h2);
    expect(verifyPassword('yardpass-owner-secret-12', h1)).toBe(true);
    expect(verifyPassword('wrong-password-1234', h1)).toBe(false);
  });

  test('PIN hashing and 5-failure lockout work cleanly', () => {
    const pinHash = hashPin('4821');
    expect(verifyPin('4821', pinHash)).toBe(true);
    expect(verifyPin('0000', pinHash)).toBe(false);

    const now = new Date(1_700_000_000_000);
    let failures = 0;
    for (let i = 0; i < MAX_PIN_FAILURES - 1; i++) {
      const s = nextPinFailureState(failures, now);
      expect(s.lockedNow).toBe(false);
      failures = s.failedPinAttempts;
    }
    const locked = nextPinFailureState(failures, now);
    expect(locked.lockedNow).toBe(true);
    expect(isPinLocked(locked.pinLockedUntil, new Date(now.getTime() + 1000))).toBe(true);
  });

  test('staff sessions enforce idle TTL and revocation', () => {
    const now = new Date(1_700_000_000_000);
    const active = {
      expiresAt: new Date(now.getTime() + 60_000),
      lastSeenAt: new Date(now.getTime() - 1000),
      revokedAt: null,
      disabledAt: null,
    };
    expect(isStaffSessionActive(active, now)).toBe(true);
    expect(isStaffSessionActive({ ...active, revokedAt: now }, now)).toBe(false);
    expect(
      isStaffSessionActive(
        { ...active, lastSeenAt: new Date(now.getTime() - STAFF_SESSION_IDLE_TTL_MS - 1) },
        now
      )
    ).toBe(false);
  });

  test('sign tokens hash deterministically and snapshotHash is order-independent', () => {
    const tok = newSignToken();
    expect(hashSignToken(tok)).toHaveLength(64);
    expect(hashSignToken(tok)).not.toBe(tok);

    const h1 = snapshotHash({
      checkInId: 'chk-1',
      readings: { returnMeterHours: 110, returnFuelPercent: 50 },
      money: { fuelCents: 3250, hourCents: 0, damageCents: 5000, totalCents: 8250 },
      damageItems: [
        { viewAngle: 'front', xPercent: 10, yPercent: 20, severity: 'minor_wear', title: 'B', estimatedCostCents: 1000 },
        { viewAngle: 'rear', xPercent: 30, yPercent: 40, severity: 'repair_needed', title: 'A', estimatedCostCents: 4000 },
      ],
      photos: [
        { viewAngle: 'rear', sha256: 'b'.repeat(64) },
        { viewAngle: 'front', sha256: 'a'.repeat(64) },
      ],
    });
    const h2 = snapshotHash({
      checkInId: 'chk-1',
      readings: { returnMeterHours: 110, returnFuelPercent: 50 },
      money: { fuelCents: 3250, hourCents: 0, damageCents: 5000, totalCents: 8250 },
      damageItems: [
        { viewAngle: 'rear', xPercent: 30, yPercent: 40, severity: 'repair_needed', title: 'A', estimatedCostCents: 4000 },
        { viewAngle: 'front', xPercent: 10, yPercent: 20, severity: 'minor_wear', title: 'B', estimatedCostCents: 1000 },
      ],
      photos: [
        { viewAngle: 'front', sha256: 'a'.repeat(64) },
        { viewAngle: 'rear', sha256: 'b'.repeat(64) },
      ],
    });
    expect(h1).toBe(h2);
    expect(h1).toHaveLength(64);
  });
});
