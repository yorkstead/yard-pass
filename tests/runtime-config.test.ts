import { describe, expect, it } from 'bun:test';
import {
  getAppInitials,
  getAuthSecret,
  parseRuntimeConfig,
  parseTerminology,
} from '@/config/runtime';

describe('runtime configuration', () => {
  it('supports all four APP_MODE values and isolation defaults', () => {
    const publicDemo = parseRuntimeConfig({ APP_MODE: 'public-demo' });
    expect(publicDemo.isDemoMode).toBe(true);
    expect(publicDemo.demoIsolation).toBe('per-visitor');

    const clientDemo = parseRuntimeConfig({ APP_MODE: 'client-demo' });
    expect(clientDemo.isDemoMode).toBe(true);
    expect(clientDemo.demoIsolation).toBe('shared');

    const production = parseRuntimeConfig({ APP_MODE: 'production' });
    expect(production.isDemoMode).toBe(false);
    expect(production.demoIsolation).toBeNull();

    const selfHosted = parseRuntimeConfig({ APP_MODE: 'self-hosted' });
    expect(selfHosted.isDemoMode).toBe(false);
    expect(selfHosted.demoIsolation).toBeNull();
    expect(selfHosted.photoStorageProvider).toBe('local');
  });

  it('allows DEMO_ISOLATION override in demo modes and ignores it outside demo', () => {
    const overridden = parseRuntimeConfig({
      APP_MODE: 'client-demo',
      DEMO_ISOLATION: 'per-visitor',
    });
    expect(overridden.demoIsolation).toBe('per-visitor');

    const prodIgnored = parseRuntimeConfig({
      APP_MODE: 'production',
      DEMO_ISOLATION: 'per-visitor',
    });
    expect(prodIgnored.demoIsolation).toBeNull();
  });

  it('validates DB_DRIVER for postgres and neon', () => {
    expect(parseRuntimeConfig({}).dbDriver).toBe('postgres');
    expect(parseRuntimeConfig({ DB_DRIVER: 'neon' }).dbDriver).toBe('neon');
    expect(() => parseRuntimeConfig({ DB_DRIVER: 'sqlite' })).toThrow();
  });

  it('requires AUTH_SECRET or SESSION_SECRET in production and self-hosted', () => {
    expect(() =>
      getAuthSecret({ APP_MODE: 'production', NODE_ENV: 'production' })
    ).toThrow();
    expect(() =>
      getAuthSecret({ APP_MODE: 'self-hosted', NODE_ENV: 'production' })
    ).toThrow();

    expect(
      getAuthSecret({
        APP_MODE: 'production',
        AUTH_SECRET: 'a-very-strong-secret-value-1234',
      })
    ).toBe('a-very-strong-secret-value-1234');

    expect(
      getAuthSecret({
        APP_MODE: 'self-hosted',
        SESSION_SECRET: 'legacy-session-secret-value-1234',
      })
    ).toBe('legacy-session-secret-value-1234');
  });

  it('parses NEXT_PUBLIC_TERMS overrides and computes app initials', () => {
    const terms = parseTerminology('{"yard":"Depot","tech":"Inspector"}');
    expect(terms.yard).toBe('Depot');
    expect(terms.tech).toBe('Inspector');
    expect(terms.contract).toBe('Rental Agreement');

    expect(getAppInitials('YardPass')).toBe('YP');
    expect(getAppInitials('Acme Rentals')).toBe('AR');
  });
});
