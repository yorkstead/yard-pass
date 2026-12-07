-- YardPass 001: real product foundation
-- Money is stored in integer cents. Timestamps are stored in UTC (timestamptz).

CREATE TABLE tenants (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug                text NOT NULL UNIQUE,
  name                text NOT NULL,
  company_name        text NOT NULL,
  address             text NOT NULL DEFAULT '',
  gate_label          text NOT NULL DEFAULT 'Yard Gate 1',
  time_zone           text NOT NULL DEFAULT 'America/Denver',
  default_hourly_rate_cents integer NOT NULL DEFAULT 0,
  default_fuel_price_cents_per_gallon integer NOT NULL DEFAULT 0,
  disclaimer_text     text NOT NULL DEFAULT '',
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE users (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id           uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  email               text NOT NULL,
  display_name        text NOT NULL,
  password_hash       text NOT NULL,
  role                text NOT NULL CHECK (role IN ('attendant', 'owner')),
  active              boolean NOT NULL DEFAULT true,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, email)
);

CREATE TABLE sessions (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id           uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  user_id             uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash          text NOT NULL UNIQUE,
  expires_at          timestamptz NOT NULL,
  created_at          timestamptz NOT NULL DEFAULT now(),
  last_seen_at        timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX sessions_user_idx ON sessions (user_id);
CREATE INDEX sessions_expiry_idx ON sessions (expires_at);

CREATE TABLE equipment (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id           uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  unit_number         text NOT NULL,
  name                text NOT NULL,
  make                text NOT NULL DEFAULT '',
  model               text NOT NULL DEFAULT '',
  category            text NOT NULL DEFAULT 'earthmoving',
  serial_number       text NOT NULL DEFAULT '',
  fuel_type           text NOT NULL DEFAULT 'diesel' CHECK (fuel_type IN ('diesel', 'unleaded')),
  fuel_tank_capacity_gallons numeric(10,2) NOT NULL CHECK (fuel_tank_capacity_gallons > 0),
  fuel_price_cents_per_gallon integer NOT NULL CHECK (fuel_price_cents_per_gallon >= 0),
  hour_rate_cents_per_hour integer NOT NULL CHECK (hour_rate_cents_per_hour >= 0),
  standard_daily_hours numeric(6,2) NOT NULL DEFAULT 8 CHECK (standard_daily_hours > 0),
  preview_image_path  text NOT NULL DEFAULT '',
  yard_location       text NOT NULL DEFAULT '',
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, unit_number)
);

CREATE TABLE contracts (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id           uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  contract_number     text NOT NULL,
  customer_name       text NOT NULL,
  company             text NOT NULL DEFAULT '',
  phone               text NOT NULL DEFAULT '',
  email               text NOT NULL DEFAULT '',
  equipment_id        uuid NOT NULL REFERENCES equipment(id) ON DELETE RESTRICT,
  status              text NOT NULL CHECK (status IN ('out_in_field', 'at_gate_pending', 'signed_and_closed', 'disputed')),
  checkout_date       date NOT NULL,
  due_date            date NOT NULL,
  outgoing_meter_hours numeric(10,1) NOT NULL CHECK (outgoing_meter_hours >= 0),
  max_contract_hours  numeric(10,1) NOT NULL CHECK (max_contract_hours >= 0),
  outgoing_fuel_percent numeric(5,2) NOT NULL CHECK (outgoing_fuel_percent BETWEEN 0 AND 100),
  outgoing_notes      text NOT NULL DEFAULT '',
  arrived_at          timestamptz,
  returned_at         timestamptz,
  created_by_user_id  uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, contract_number)
);
CREATE INDEX contracts_tenant_status_idx ON contracts (tenant_id, status);

CREATE TABLE check_ins (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id           uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  contract_id         uuid NOT NULL REFERENCES contracts(id) ON DELETE CASCADE,
  revision_of_id      uuid REFERENCES check_ins(id) ON DELETE SET NULL,
  revision_number     integer NOT NULL DEFAULT 1,
  status              text NOT NULL CHECK (status IN ('draft', 'pending_signature', 'signed', 'disputed')),
  technician_user_id  uuid REFERENCES users(id) ON DELETE SET NULL,
  technician_name     text NOT NULL DEFAULT '',
  observed_at         timestamptz NOT NULL DEFAULT now(),
  -- readings
  return_meter_hours  numeric(10,1),
  return_fuel_percent numeric(5,2),
  -- rate snapshot: later price changes never alter an old record
  rate_snapshot       jsonb NOT NULL DEFAULT '{}'::jsonb,
  -- server calculated money (integer cents)
  calculated_fuel_cents integer NOT NULL DEFAULT 0,
  calculated_hour_cents integer NOT NULL DEFAULT 0,
  calculated_damage_cents integer NOT NULL DEFAULT 0,
  calculated_total_cents integer NOT NULL DEFAULT 0,
  damage_notes        text NOT NULL DEFAULT '',
  approval_method     text CHECK (approval_method IN ('customer_phone_link', 'tech_on_glass')),
  signed_by           text,
  signed_at           timestamptz,
  signature_path      text,
  decision_note       text,
  snapshot_hash       text,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX check_ins_tenant_contract_idx ON check_ins (tenant_id, contract_id);
CREATE INDEX check_ins_contract_idx ON check_ins (contract_id);

CREATE TABLE photos (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id           uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  check_in_id         uuid NOT NULL REFERENCES check_ins(id) ON DELETE CASCADE,
  view_angle          text NOT NULL CHECK (view_angle IN ('front', 'cab', 'tracks', 'rear')),
  label               text NOT NULL,
  storage_key         text NOT NULL,
  mime_type           text NOT NULL,
  byte_size           integer NOT NULL CHECK (byte_size > 0),
  sha256              text NOT NULL,
  captured_at         timestamptz NOT NULL DEFAULT now(),
  uploaded_by_user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at          timestamptz NOT NULL DEFAULT now(),
  UNIQUE (check_in_id, view_angle)
);
CREATE INDEX photos_check_in_idx ON photos (check_in_id);

CREATE TABLE damage_items (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id           uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  check_in_id         uuid NOT NULL REFERENCES check_ins(id) ON DELETE CASCADE,
  photo_id            uuid REFERENCES photos(id) ON DELETE SET NULL,
  view_angle          text NOT NULL CHECK (view_angle IN ('front', 'cab', 'tracks', 'rear')),
  x_percent           numeric(5,2) NOT NULL CHECK (x_percent BETWEEN 0 AND 100),
  y_percent           numeric(5,2) NOT NULL CHECK (y_percent BETWEEN 0 AND 100),
  severity            text NOT NULL CHECK (severity IN ('minor_wear', 'repair_needed', 'safety_critical')),
  title               text NOT NULL,
  notes               text NOT NULL DEFAULT '',
  estimated_cost_cents integer NOT NULL DEFAULT 0 CHECK (estimated_cost_cents >= 0),
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX damage_items_check_in_idx ON damage_items (check_in_id);

CREATE TABLE sign_links (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id           uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  check_in_id         uuid NOT NULL REFERENCES check_ins(id) ON DELETE CASCADE,
  token_hash          text NOT NULL UNIQUE,
  expires_at          timestamptz NOT NULL,
  revoked_at          timestamptz,
  created_by_user_id  uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at          timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX sign_links_check_in_idx ON sign_links (check_in_id);
CREATE INDEX sign_links_expiry_idx ON sign_links (expires_at);

CREATE TABLE approval_events (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id           uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  check_in_id         uuid NOT NULL REFERENCES check_ins(id) ON DELETE CASCADE,
  event_type          text NOT NULL,
  actor_type          text NOT NULL CHECK (actor_type IN ('staff', 'customer', 'system')),
  actor_id            text,
  actor_name          text,
  payload             jsonb NOT NULL DEFAULT '{}'::jsonb,
  snapshot_hash       text,
  created_at          timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX approval_events_check_in_idx ON approval_events (check_in_id, created_at);
