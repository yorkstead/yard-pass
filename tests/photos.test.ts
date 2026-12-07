import { describe, expect, test } from 'bun:test';
import {
  ALLOWED_PHOTO_TYPES,
  MAX_PHOTO_BYTES,
  decodeDataUrlPng,
  extensionForContentType,
  photoKey,
  signatureKey,
  sniffImageContentType,
} from '../lib/storage/photo-storage';

describe('photo rules', () => {
  test('only three image types are allowed, up to 1 MB', () => {
    expect(ALLOWED_PHOTO_TYPES).toEqual(['image/jpeg', 'image/png', 'image/webp']);
    expect(MAX_PHOTO_BYTES).toBe(1024 * 1024);
  });

  test('keys are scoped by tenant and check-in', () => {
    expect(photoKey('tenant-1', 'chk-1', 'front', 'jpg')).toBe(
      'tenants/tenant-1/check-ins/chk-1/front.jpg'
    );
    expect(signatureKey('tenant-1', 'chk-1')).toBe('tenants/tenant-1/check-ins/chk-1/signature.png');
  });

  test('extensions follow the content type', () => {
    expect(extensionForContentType('image/png')).toBe('png');
    expect(extensionForContentType('image/webp')).toBe('webp');
    expect(extensionForContentType('image/jpeg')).toBe('jpg');
  });
});

describe('content sniffing', () => {
  const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
  const webp = Buffer.concat([
    Buffer.from('RIFF', 'ascii'),
    Buffer.from([0, 0, 0, 0]),
    Buffer.from('WEBP', 'ascii'),
    Buffer.from([0, 0, 0, 0]),
  ]);

  test('real image bytes are recognised', () => {
    expect(sniffImageContentType(jpeg)).toBe('image/jpeg');
    expect(sniffImageContentType(png)).toBe('image/png');
    expect(sniffImageContentType(webp)).toBe('image/webp');
  });

  test('a renamed file is rejected', () => {
    expect(sniffImageContentType(Buffer.from('<?php echo 1; ?>'))).toBeNull();
    expect(sniffImageContentType(Buffer.alloc(4))).toBeNull();
  });
});

describe('signature decoding', () => {
  test('a png data url decodes to bytes', () => {
    const bytes = decodeDataUrlPng('data:image/png;base64,aGVsbG8=');
    expect(bytes?.toString('utf8')).toBe('hello');
  });

  test('other data urls are rejected', () => {
    expect(decodeDataUrlPng('data:image/jpeg;base64,aGVsbG8=')).toBeNull();
    expect(decodeDataUrlPng('not a data url')).toBeNull();
    expect(decodeDataUrlPng('')).toBeNull();
  });
});
