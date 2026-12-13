import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { getAuthSecret } from '@/config/runtime';

export const MAX_PHOTO_BYTES = 10 * 1024 * 1024;
export const PHOTO_URL_TTL_SECONDS = 300;

export type AllowedImageMime = 'image/jpeg' | 'image/png' | 'image/webp';

export function sniffImageContentType(bytes: Uint8Array): AllowedImageMime | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'image/png';
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'image/webp';
  }
  return null;
}

export function sha256Hex(bytes: Uint8Array): string {
  return createHash('sha256').update(bytes).digest('hex');
}

function signingSecret(): string {
  try {
    return getAuthSecret() || 'yardpass-dev-media-signing-fallback';
  } catch {
    return (
      process.env.AUTH_SECRET ||
      process.env.SESSION_SECRET ||
      'yardpass-dev-media-signing-fallback'
    );
  }
}

export function signMediaReadUrl(
  key: string,
  ttlSeconds = PHOTO_URL_TTL_SECONDS,
  nowMs = Date.now()
): string {
  const exp = Math.floor(nowMs / 1000) + ttlSeconds;
  const sig = createHmac('sha256', signingSecret())
    .update(`${key}:${exp}`)
    .digest('base64url');
  return `/api/media?key=${encodeURIComponent(key)}&exp=${exp}&sig=${encodeURIComponent(sig)}`;
}

export function verifyMediaReadSignature(
  key: string,
  expParam: string | null,
  sigParam: string | null,
  nowMs = Date.now()
): boolean {
  if (!expParam || !sigParam) return false;
  const exp = Number.parseInt(expParam, 10);
  if (!Number.isFinite(exp) || Math.floor(nowMs / 1000) > exp) return false;
  const expected = createHmac('sha256', signingSecret())
    .update(`${key}:${exp}`)
    .digest('base64url');
  const a = Buffer.from(sigParam, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  return a.length === b.length && timingSafeEqual(a, b);
}
