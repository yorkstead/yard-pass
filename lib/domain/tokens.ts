import { createHash, randomBytes } from 'node:crypto';

/**
 * Sign-link tokens.
 *
 * The plaintext token exists only in the response that issues the link. The
 * server stores its SHA-256 hash, so a database leak does not hand out working
 * sign links.
 */

/** At least 128 bits of randomness. */
export function newSignToken(): string {
  return randomBytes(32).toString('base64url');
}

export function hashSignToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}
