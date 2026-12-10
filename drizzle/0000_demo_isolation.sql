-- Demo-session isolation columns.
-- Rollback: ALTER TABLE yards DROP COLUMN last_demo_reset_at,
--   DROP COLUMN expires_at, DROP COLUMN is_demo;
-- Existing shared yard rows remain is_demo = false and are never deleted.

ALTER TABLE yards
  ADD COLUMN IF NOT EXISTS is_demo BOOLEAN NOT NULL DEFAULT FALSE;
--> statement-breakpoint
ALTER TABLE yards
  ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ;
--> statement-breakpoint
ALTER TABLE yards
  ADD COLUMN IF NOT EXISTS last_demo_reset_at TIMESTAMPTZ;
