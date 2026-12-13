import { describe, expect, test } from 'bun:test';
import {
  sha256Hex,
  signMediaReadUrl,
  sniffImageContentType,
  verifyMediaReadSignature,
} from '@/lib/photo-validation';

describe('Spec 002 private photo validation and signed media URLs', () => {
  test('sniffs JPEG, PNG, and WebP magic bytes and rejects forged bytes', () => {
    expect(sniffImageContentType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe('image/jpeg');
    expect(
      sniffImageContentType(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    ).toBe('image/png');
    expect(
      sniffImageContentType(
        new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50])
      )
    ).toBe('image/webp');
    expect(sniffImageContentType(new Uint8Array([0x3c, 0x73, 0x76, 0x67]))).toBeNull();
    expect(sha256Hex(new Uint8Array([1, 2, 3]))).toHaveLength(64);
  });

  test('signs and verifies short-lived /api/media URLs', () => {
    const key = 'yards/yard-1/chk-1/photo.jpg';
    const now = 1_700_000_000_000;
    const url = signMediaReadUrl(key, 300, now);
    const parsed = new URL(url, 'http://localhost:3000');
    const exp = parsed.searchParams.get('exp');
    const sig = parsed.searchParams.get('sig');
    expect(verifyMediaReadSignature(key, exp, sig, now + 10_000)).toBe(true);
    expect(verifyMediaReadSignature(key, exp, sig, now + 400_000)).toBe(false);
    expect(verifyMediaReadSignature('yards/yard-2/chk-1/photo.jpg', exp, sig, now)).toBe(false);
  });
});
