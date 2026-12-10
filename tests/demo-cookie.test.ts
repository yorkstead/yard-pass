import { describe, expect, it } from 'bun:test';
import { signDemoCookie, verifyDemoCookie } from '@/lib/demo-cookie';

describe('demo cookie signing and verification', () => {
  const secret = 'test-demo-cookie-secret-1234567890';
  const validYardId = 'demo-0123456789abcdef';

  it('round-trips a valid signed cookie', () => {
    const now = 1_700_000_000;
    const token = signDemoCookie({ yardId: validYardId, exp: now + 3600 }, secret);
    const verified = verifyDemoCookie(token, secret, now);
    expect(verified).toEqual({ yardId: validYardId, exp: now + 3600 });
  });

  it('rejects tampered signatures and expired tokens', () => {
    const now = 1_700_000_000;
    const token = signDemoCookie({ yardId: validYardId, exp: now + 3600 }, secret);
    expect(verifyDemoCookie(`${token}x`, secret, now)).toBeNull();
    expect(verifyDemoCookie(token, secret, now + 3601)).toBeNull();
  });

  it('rejects malformed yard ids', () => {
    const now = 1_700_000_000;
    const token = signDemoCookie({ yardId: 'yard-denver-west', exp: now + 3600 }, secret);
    expect(verifyDemoCookie(token, secret, now)).toBeNull();
  });
});
