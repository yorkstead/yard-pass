import crypto from 'crypto';
import type { UserRole } from '@/lib/types';

declare global {
  var _yardpassSessionSecret: string | undefined;
}

function getSessionSecret(): string {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) {
    return process.env.SESSION_SECRET;
  }
  if (!global._yardpassSessionSecret) {
    global._yardpassSessionSecret = crypto.randomBytes(32).toString('hex');
  }
  return global._yardpassSessionSecret;
}

export interface SignedSessionPayload {
  role: UserRole;
  yardId: string;
  userName: string;
  exp: number;
}

export function timingSafePinEqual(provided: string, expected: string): boolean {
  const a = Buffer.from(provided, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function createSessionToken(payload: Omit<SignedSessionPayload, 'exp'>): string {
  const fullPayload: SignedSessionPayload = {
    ...payload,
    exp: Date.now() + 12 * 60 * 60 * 1000, // 12 hours
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySessionToken(authHeader: string | null): SignedSessionPayload | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice('Bearer '.length).trim();
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [encoded, providedSig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');

  if (!timingSafePinEqual(providedSig, expectedSig)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SignedSessionPayload;
    if (typeof parsed.exp !== 'number' || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function computeServerAuditHash(input: {
  id: string;
  contractId: string;
  equipmentId: string;
  returnMeterHours: number;
  returnFuelPercent: number;
  calculatedFuelCost: number;
  calculatedHourCost: number;
  damageTotalCost: number;
  signedBy: string;
  signedAt: string;
}): string {
  const payload = [
    input.id,
    input.contractId,
    input.equipmentId,
    input.returnMeterHours,
    input.returnFuelPercent,
    input.calculatedFuelCost,
    input.calculatedHourCost,
    input.damageTotalCost,
    input.signedBy,
    input.signedAt,
  ].join('|');

  const digest = crypto.createHash('sha256').update(payload).digest('hex');
  return `YP-SEC-${digest.substring(0, 16).toUpperCase()}`;
}

export function isSafeMediaUrl(url: string): boolean {
  if (!url) return false;
  if (url.startsWith('/images/')) return true;
  if (url.startsWith('/api/media')) return true;
  if (url.startsWith('https://')) return true;
  if (url.startsWith('data:image/')) return true;
  return false;
}
