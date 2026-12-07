import { describe, expect, test } from 'bun:test';
import { hashPassword, passwordProblem, verifyPassword } from '../lib/auth/password';
import { hashSignToken, newSignToken } from '../lib/domain/tokens';
import { snapshotHash } from '../lib/domain/snapshot';

describe('password hashing', () => {
  test('a password verifies against its own hash', async () => {
    const hash = await hashPassword('correct horse battery');
    expect(await verifyPassword('correct horse battery', hash)).toBe(true);
  });

  test('a wrong password does not verify', async () => {
    const hash = await hashPassword('correct horse battery');
    expect(await verifyPassword('wrong password', hash)).toBe(false);
  });

  test('each hash uses a fresh salt', async () => {
    const first = await hashPassword('same password');
    const second = await hashPassword('same password');
    expect(first).not.toBe(second);
    expect(await verifyPassword('same password', second)).toBe(true);
  });

  test('a malformed stored hash never verifies', async () => {
    expect(await verifyPassword('anything', 'not-a-hash')).toBe(false);
    expect(await verifyPassword('anything', 'scrypt$only-one-part')).toBe(false);
  });

  test('short passwords are rejected', () => {
    expect(passwordProblem('short')).toBeTruthy();
    expect(passwordProblem('long-enough-password')).toBeNull();
  });
});

describe('sign tokens', () => {
  test('tokens are long and unique', () => {
    const first = newSignToken();
    const second = newSignToken();
    expect(first).not.toBe(second);
    expect(first.length).toBeGreaterThanOrEqual(22);
  });

  test('only the hash is stored, and it matches the token', () => {
    const token = newSignToken();
    const hash = hashSignToken(token);
    expect(hash).not.toBe(token);
    expect(hashSignToken(token)).toBe(hash);
    expect(hash).toHaveLength(64);
  });
});

describe('snapshot hash', () => {
  const base = {
    checkInId: 'chk-1',
    readings: { returnMeterHours: 856.7, returnFuelPercent: 37.5 },
    money: { fuelCents: 6420, hourCents: 29250, damageCents: 12500, totalCents: 48170 },
    damageItems: [
      {
        viewAngle: 'front',
        xPercent: 45,
        yPercent: 38,
        severity: 'repair_needed',
        title: 'Boom Guard Bent',
        estimatedCostCents: 12500,
      },
    ],
    photos: [{ viewAngle: 'front', sha256: 'abc123' }],
  };

  test('the same record always hashes the same', () => {
    expect(snapshotHash(base)).toBe(snapshotHash({ ...base }));
  });

  test('a changed amount changes the hash', () => {
    const changed = {
      ...base,
      money: { ...base.money, totalCents: 48171 },
    };
    expect(snapshotHash(changed)).not.toBe(snapshotHash(base));
  });

  test('a changed photo changes the hash', () => {
    const changed = {
      ...base,
      photos: [{ viewAngle: 'front', sha256: 'different' }],
    };
    expect(snapshotHash(changed)).not.toBe(snapshotHash(base));
  });

  test('order of items does not change the hash', () => {
    const reordered = {
      ...base,
      damageItems: [...base.damageItems].reverse(),
      photos: [...base.photos].reverse(),
    };
    expect(snapshotHash(reordered)).toBe(snapshotHash(base));
  });
});
