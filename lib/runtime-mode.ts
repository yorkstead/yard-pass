export type AppRuntimeMode = 'local' | 'hosted_demo' | 'client_production';

const VALID_MODES: AppRuntimeMode[] = ['local', 'hosted_demo', 'client_production'];
const configuredMode = process.env.APP_RUNTIME_MODE?.trim();

if (configuredMode && !VALID_MODES.includes(configuredMode as AppRuntimeMode)) {
  throw new Error(
    `APP_RUNTIME_MODE must be one of: ${VALID_MODES.join(', ')}.`
  );
}

/** Runtime mode is parsed once per server process. */
const APP_MODE = (configuredMode || 'local') as AppRuntimeMode;

export function getRuntimeMode(): AppRuntimeMode {
  return APP_MODE;
}

export function isDemoMode(): boolean {
  return APP_MODE === 'local' || APP_MODE === 'hosted_demo';
}

export function assertRuntimeEnvironment(): void {
  if (APP_MODE !== 'local' && !process.env.SESSION_SECRET?.trim()) {
    throw new Error('SESSION_SECRET is required when APP_RUNTIME_MODE is hosted_demo or client_production.');
  }
}

export function getSessionSecret(): string {
  assertRuntimeEnvironment();
  const configured = process.env.SESSION_SECRET?.trim();
  if (configured) return configured;

  // Local development only. Hosted modes refuse to start without a stable secret.
  return 'yardpass-local-development-session-secret';
}

