import { afterEach, describe, expect, it } from 'bun:test';
import { NextRequest } from 'next/server';
import { POST as resetDemoPost } from '@/app/api/demo/reset/route';
import { POST as sessionDemoPost } from '@/app/api/demo/session/route';
import {
  assertDemoModeEnabled,
  buildDemoIds,
  DemoModeDisabledError,
} from '@/db/reset-demo';

const ORIGINAL_ENV = {
  APP_MODE: process.env.APP_MODE,
  AUTH_SECRET: process.env.AUTH_SECRET,
  DATABASE_URL: process.env.DATABASE_URL,
};

afterEach(() => {
  process.env.APP_MODE = ORIGINAL_ENV.APP_MODE;
  process.env.AUTH_SECRET = ORIGINAL_ENV.AUTH_SECRET;
  process.env.DATABASE_URL = ORIGINAL_ENV.DATABASE_URL;
});

describe('demo reset and session guards', () => {
  it('returns 403 from /api/demo/reset and /api/demo/session in production and self-hosted', async () => {
    process.env.AUTH_SECRET = 'test-auth-secret-for-unit-tests-1234';

    for (const mode of ['production', 'self-hosted']) {
      process.env.APP_MODE = mode;

      const resetReq = new NextRequest('http://localhost:3000/api/demo/reset', {
        method: 'POST',
      });
      const resetRes = await resetDemoPost(resetReq);
      expect(resetRes.status).toBe(403);

      const sessionReq = new NextRequest('http://localhost:3000/api/demo/session', {
        method: 'POST',
      });
      const sessionRes = await sessionDemoPost(sessionReq);
      expect(sessionRes.status).toBe(403);

      expect(() => assertDemoModeEnabled()).toThrow(DemoModeDisabledError);
    }
  });

  it('requires a demo cookie on /api/demo/reset in per-visitor public-demo when DB is configured', async () => {
    process.env.APP_MODE = 'public-demo';
    process.env.AUTH_SECRET = 'test-auth-secret-for-unit-tests-1234';
    process.env.DATABASE_URL = 'postgresql://user:pass@localhost:5432/yardpass_test';

    const req = new NextRequest('http://localhost:3000/api/demo/reset', {
      method: 'POST',
    });
    const res = await resetDemoPost(req);
    expect(res.status).toBe(401);
  });

  it('generates collision-free demo clone IDs per visitor suffix', () => {
    const a = buildDemoIds('0123456789abcdef');
    const b = buildDemoIds('fedcba9876543210');
    expect(a.yard).not.toBe(b.yard);
    expect(a.equipment('eq-1')).not.toBe(b.equipment('eq-1'));
    expect(a.contract('rc-1')).not.toBe(b.contract('rc-1'));
    expect(a.checkIn('chk-1')).not.toBe(b.checkIn('chk-1'));
    expect(a.contractNumber('YP-100')).not.toBe(b.contractNumber('YP-100'));
    expect(a.accessToken()).not.toBe(a.accessToken());
  });
});
