import crypto from 'node:crypto';

export const DEMO_COOKIE_NAME = 'yp_demo';
export const DEMO_SESSION_TTL_SECONDS = 24 * 60 * 60;

export interface DemoCookiePayload {
  yardId: string;
  exp: number;
}

function hmac(value: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(value).digest('base64url');
}

function constantTimeEqual(left: string, right: string): boolean {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function signDemoCookie(
  payload: DemoCookiePayload,
  secret: string
): string {
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${encoded}.${hmac(encoded, secret)}`;
}

export function verifyDemoCookie(
  token: string | null | undefined,
  secret: string,
  nowSeconds = Math.floor(Date.now() / 1000)
): DemoCookiePayload | null {
  if (!token) return null;
  const [encoded, suppliedSignature, extra] = token.split('.');
  if (!encoded || !suppliedSignature || extra !== undefined) return null;

  if (!constantTimeEqual(hmac(encoded, secret), suppliedSignature)) return null;

  try {
    const payload = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as Partial<DemoCookiePayload>;
    if (
      typeof payload.yardId !== 'string' ||
      !/^demo-[a-f0-9]{16}$/.test(payload.yardId) ||
      typeof payload.exp !== 'number' ||
      !Number.isSafeInteger(payload.exp) ||
      payload.exp <= nowSeconds
    ) {
      return null;
    }
    return { yardId: payload.yardId, exp: payload.exp };
  } catch {
    return null;
  }
}
