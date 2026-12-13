-- Spec 002 client deliverable: integer-cent columns, auth/memberships/sessions, private photos, damage items, hashed sign links, and append-only audit events.
--
-- Rollback:
--   DROP TABLE IF EXISTS audit_events;
--   DROP TABLE IF EXISTS sign_links;
--   DROP TABLE IF EXISTS damage_items;
--   DROP TABLE IF EXISTS photos;
--   DROP TABLE IF EXISTS sessions;
--   DROP TABLE IF EXISTS memberships;
--   DROP TABLE IF EXISTS users;
--   ALTER TABLE return_check_ins
--     DROP COLUMN IF EXISTS revision_number,
--     DROP COLUMN IF EXISTS revision_of_id,
--     DROP COLUMN IF EXISTS snapshot_hash,
--     DROP COLUMN IF EXISTS rate_snapshot,
--     DROP COLUMN IF EXISTS total_cents,
--     DROP COLUMN IF EXISTS damage_cents,
--     DROP COLUMN IF EXISTS hour_cents,
--     DROP COLUMN IF EXISTS fuel_cents;

BEGIN;

ALTER TABLE return_check_ins
  ADD COLUMN IF NOT EXISTS fuel_cents INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS hour_cents INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS damage_cents INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS total_cents INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS rate_snapshot JSONB,
  ADD COLUMN IF NOT EXISTS snapshot_hash VARCHAR(64),
  ADD COLUMN IF NOT EXISTS revision_of_id VARCHAR(64),
  ADD COLUMN IF NOT EXISTS revision_number INTEGER NOT NULL DEFAULT 1;

CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(64) PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  display_name VARCHAR(255) NOT NULL,
  password_hash TEXT NOT NULL,
  pin_hash TEXT,
  failed_pin_attempts INTEGER NOT NULL DEFAULT 0,
  pin_locked_until TIMESTAMPTZ,
  disabled_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS memberships (
  id VARCHAR(64) PRIMARY KEY,
  user_id VARCHAR(64) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  yard_id VARCHAR(64) NOT NULL REFERENCES yards(id) ON DELETE CASCADE,
  role VARCHAR(32) NOT NULL CHECK (role IN ('yard_tech', 'counter_manager', 'owner')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS memberships_user_yard_idx ON memberships (user_id, yard_id);
CREATE INDEX IF NOT EXISTS memberships_yard_idx ON memberships (yard_id);

CREATE TABLE IF NOT EXISTS sessions (
  id VARCHAR(64) PRIMARY KEY,
  token_hash VARCHAR(64) NOT NULL UNIQUE,
  user_id VARCHAR(64) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  yard_id VARCHAR(64) NOT NULL REFERENCES yards(id) ON DELETE CASCADE,
  role VARCHAR(32) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS sessions_user_idx ON sessions (user_id);
CREATE INDEX IF NOT EXISTS sessions_yard_idx ON sessions (yard_id);

CREATE TABLE IF NOT EXISTS photos (
  id VARCHAR(64) PRIMARY KEY,
  yard_id VARCHAR(64) NOT NULL REFERENCES yards(id) ON DELETE CASCADE,
  check_in_id VARCHAR(64) NOT NULL REFERENCES return_check_ins(id) ON DELETE CASCADE,
  view_angle VARCHAR(32) NOT NULL,
  storage_key TEXT NOT NULL UNIQUE,
  content_type VARCHAR(64) NOT NULL,
  byte_size INTEGER NOT NULL,
  sha256 VARCHAR(64) NOT NULL,
  uploaded_by_user_id VARCHAR(64),
  captured_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS photos_checkin_idx ON photos (check_in_id);
CREATE INDEX IF NOT EXISTS photos_yard_idx ON photos (yard_id);

CREATE TABLE IF NOT EXISTS damage_items (
  id VARCHAR(64) PRIMARY KEY,
  yard_id VARCHAR(64) NOT NULL REFERENCES yards(id) ON DELETE CASCADE,
  check_in_id VARCHAR(64) NOT NULL REFERENCES return_check_ins(id) ON DELETE CASCADE,
  photo_id VARCHAR(64) REFERENCES photos(id) ON DELETE SET NULL,
  view_angle VARCHAR(32) NOT NULL,
  x_percent INTEGER NOT NULL,
  y_percent INTEGER NOT NULL,
  severity VARCHAR(32) NOT NULL,
  title VARCHAR(200) NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  estimated_cost_cents INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS damage_items_checkin_idx ON damage_items (check_in_id);

CREATE TABLE IF NOT EXISTS sign_links (
  id VARCHAR(64) PRIMARY KEY,
  yard_id VARCHAR(64) NOT NULL REFERENCES yards(id) ON DELETE CASCADE,
  check_in_id VARCHAR(64) NOT NULL REFERENCES return_check_ins(id) ON DELETE CASCADE,
  token_hash VARCHAR(64) NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ,
  used_at TIMESTAMPTZ,
  decision VARCHAR(32),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS sign_links_checkin_idx ON sign_links (check_in_id);
CREATE INDEX IF NOT EXISTS sign_links_yard_idx ON sign_links (yard_id);

CREATE TABLE IF NOT EXISTS audit_events (
  id VARCHAR(64) PRIMARY KEY,
  yard_id VARCHAR(64) NOT NULL REFERENCES yards(id) ON DELETE CASCADE,
  check_in_id VARCHAR(64) NOT NULL REFERENCES return_check_ins(id) ON DELETE CASCADE,
  actor_user_id VARCHAR(64),
  actor_type VARCHAR(32) NOT NULL,
  event_type VARCHAR(64) NOT NULL,
  snapshot_hash VARCHAR(64),
  payload_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS audit_events_checkin_idx ON audit_events (check_in_id);
CREATE INDEX IF NOT EXISTS audit_events_yard_idx ON audit_events (yard_id);

COMMIT;
