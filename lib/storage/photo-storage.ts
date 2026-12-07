/**
 * Private photo storage.
 *
 * The bucket is never public. Staff and the matching approval link receive
 * short-lived signed URLs that are minted by the server after an access check.
 */

export interface StoredObject {
  key: string;
  byteSize: number;
  contentType: string;
  sha256: string;
}

export interface PhotoStorage {
  /** Put an object into private storage. */
  put(key: string, body: Buffer, contentType: string): Promise<StoredObject>;
  /** A URL that grants read access for a short time. */
  signedReadUrl(key: string, expiresInSeconds: number): Promise<string>;
  /** Remove an object. */
  delete(key: string): Promise<void>;
}

export const ALLOWED_PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const MAX_PHOTO_BYTES = 1024 * 1024; // 1 MB, per the spec
export const PHOTO_URL_TTL_SECONDS = 300;

export function photoKey(tenantId: string, checkInId: string, viewAngle: string, extension: string): string {
  return `tenants/${tenantId}/check-ins/${checkInId}/${viewAngle}.${extension}`;
}

export function signatureKey(tenantId: string, checkInId: string): string {
  return `tenants/${tenantId}/check-ins/${checkInId}/signature.png`;
}

/** A drawn signature arrives as a PNG data URL from the canvas. */
export function decodeDataUrlPng(dataUrl: string): Buffer | null {
  const match = /^data:image\/png;base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl.trim());
  if (!match) return null;
  return Buffer.from(match[1], 'base64');
}

export function extensionForContentType(contentType: string): string {
  switch (contentType) {
    case 'image/png':
      return 'png';
    case 'image/webp':
      return 'webp';
    default:
      return 'jpg';
  }
}

/** Check the bytes as well as the declared type: a renamed file is rejected. */
export function sniffImageContentType(buffer: Buffer): string | null {
  if (buffer.length < 12) return null;

  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'image/jpeg';
  if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return 'image/png';
  }
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }

  return null;
}
