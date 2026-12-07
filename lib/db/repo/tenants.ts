import 'server-only';

import { query, queryOne } from '@/lib/db/client';
import { hashPassword, verifyPassword } from '@/lib/auth/password';
import type { SessionUser, TenantSettings, UserRole } from '@/lib/domain/types';

interface TenantRow {
  id: string;
  slug: string;
  name: string;
  company_name: string;
  address: string;
  gate_label: string;
  time_zone: string;
  disclaimer_text: string;
}

export function mapTenant(row: TenantRow): TenantSettings {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    companyName: row.company_name,
    address: row.address,
    gateLabel: row.gate_label,
    timeZone: row.time_zone,
    disclaimerText: row.disclaimer_text,
  };
}

export async function getTenantBySlug(slug: string): Promise<TenantSettings | null> {
  const row = await queryOne<TenantRow>('SELECT * FROM tenants WHERE slug = $1', [slug]);
  return row ? mapTenant(row) : null;
}

export async function getTenantById(id: string): Promise<TenantSettings | null> {
  const row = await queryOne<TenantRow>('SELECT * FROM tenants WHERE id = $1', [id]);
  return row ? mapTenant(row) : null;
}

interface UserRow {
  id: string;
  tenant_id: string;
  email: string;
  display_name: string;
  password_hash: string;
  role: UserRole;
  active: boolean;
}

/** Staff sign-in. The tenant comes from the email domain mapping, not the request. */
export async function authenticateStaff(
  tenantSlug: string,
  email: string,
  password: string
): Promise<SessionUser | null> {
  const tenant = await getTenantBySlug(tenantSlug);
  if (!tenant) return null;

  const row = await queryOne<UserRow>(
    `SELECT * FROM users WHERE tenant_id = $1 AND lower(email) = lower($2) AND active = true`,
    [tenant.id, email]
  );
  if (!row) return null;

  const ok = await verifyPassword(password, row.password_hash);
  if (!ok) return null;

  return {
    userId: row.id,
    tenantId: row.tenant_id,
    email: row.email,
    displayName: row.display_name,
    role: row.role,
  };
}

export async function createStaffUser(input: {
  tenantId: string;
  email: string;
  displayName: string;
  password: string;
  role: UserRole;
}): Promise<string> {
  const passwordHash = await hashPassword(input.password);
  const row = await queryOne<{ id: string }>(
    `INSERT INTO users (tenant_id, email, display_name, password_hash, role)
     VALUES ($1, $2, $3, $4, $5) RETURNING id`,
    [input.tenantId, input.email, input.displayName, passwordHash, input.role]
  );
  if (!row) throw new Error('Could not create the user.');
  return row.id;
}

export async function listStaffUsers(tenantId: string): Promise<
  Array<{ id: string; email: string; displayName: string; role: UserRole; active: boolean }>
> {
  const rows = await query<{
    id: string;
    email: string;
    display_name: string;
    role: UserRole;
    active: boolean;
  }>(
    `SELECT id, email, display_name, role, active FROM users WHERE tenant_id = $1 ORDER BY display_name`,
    [tenantId]
  );
  return rows.map((row) => ({
    id: row.id,
    email: row.email,
    displayName: row.display_name,
    role: row.role,
    active: row.active,
  }));
}
