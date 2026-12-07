/**
 * Runtime mode decides what the server is allowed to do.
 *
 * - local        : a yard machine, single tenant, demo shortcuts available
 * - hosted_demo  : a public demo, seeded data, demo shortcuts available
 * - pilot        : a paying yard, no demo shortcuts, real data only
 */
export type RuntimeMode = 'local' | 'hosted_demo' | 'pilot';

export function getRuntimeMode(): RuntimeMode {
  const raw = (process.env.YARDPASS_RUNTIME_MODE ?? 'local').toLowerCase();
  if (raw === 'hosted_demo' || raw === 'pilot') return raw;
  return 'local';
}

export function demoShortcutsEnabled(): boolean {
  return getRuntimeMode() !== 'pilot';
}

export function dataResetEnabled(): boolean {
  return getRuntimeMode() !== 'pilot';
}

export function isPilot(): boolean {
  return getRuntimeMode() === 'pilot';
}
