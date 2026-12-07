import 'server-only';

import { query, queryOne } from '@/lib/db/client';
import { hashSignToken, newSignToken } from '@/lib/domain/tokens';

export { hashSignToken, newSignToken };

/** D4: a sign link is valid for seven days. */
export const SIGN_LINK_TTL_DAYS = 7;

export interface SignLinkRow {
  id: string;
  tenant_id: string;
  check_in_id: string;
  token_hash: string;
  expires_at: Date;
  revoked_at: Date | null;
  created_at: Date;
}

export interface IssuedLink {
  id: string;
  token: string;
  expiresAt: Date;
}

/**
 * Issue a sign link. The plaintext token exists only in this response; the
 * server stores its hash.
 */
export async function issueSignLink(
  tenantId: string,
  userId: string,
  checkInId: string
): Promise<IssuedLink> {
  const token = newSignToken();
  const expiresAt = new Date(Date.now() + SIGN_LINK_TTL_DAYS * 24 * 60 * 60 * 1000);

  // Editing a pending check-in revokes the old link.
  await query(
    'UPDATE sign_links SET revoked_at = now() WHERE check_in_id = $1 AND revoked_at IS NULL',
    [checkInId]
  );

  const row = await queryOne<{ id: string }>(
    `INSERT INTO sign_links (tenant_id, check_in_id, token_hash, expires_at, created_by_user_id)
     VALUES ($1,$2,$3,$4,$5) RETURNING id`,
    [tenantId, checkInId, hashSignToken(token), expiresAt.toISOString(), userId]
  );
  if (!row) throw new Error('Could not create the sign-off link.');

  return { id: row.id, token, expiresAt };
}

export async function revokeSignLink(tenantId: string, checkInId: string): Promise<void> {
  await query(
    'UPDATE sign_links SET revoked_at = now() WHERE tenant_id = $1 AND check_in_id = $2 AND revoked_at IS NULL',
    [tenantId, checkInId]
  );
}

export async function activeSignLink(
  tenantId: string,
  checkInId: string
): Promise<SignLinkRow | null> {
  return queryOne<SignLinkRow>(
    `SELECT * FROM sign_links
      WHERE tenant_id = $1 AND check_in_id = $2 AND revoked_at IS NULL AND expires_at > now()
      ORDER BY created_at DESC LIMIT 1`,
    [tenantId, checkInId]
  );
}

/** Resolve a customer token. Expired, revoked or unknown tokens resolve to nothing. */
export async function resolveSignToken(token: string): Promise<SignLinkRow | null> {
  return queryOne<SignLinkRow>(
    `SELECT * FROM sign_links
      WHERE token_hash = $1 AND revoked_at IS NULL AND expires_at > now()`,
    [hashSignToken(token)]
  );
}
