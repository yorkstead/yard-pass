import { afterEach, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { parseMediaKey, readPhoto, uploadPhoto } from '@/lib/photo-storage';

const ORIGINAL_ENV = {
  APP_MODE: process.env.APP_MODE,
  PHOTO_STORAGE_PROVIDER: process.env.PHOTO_STORAGE_PROVIDER,
  PHOTO_STORAGE_DIR: process.env.PHOTO_STORAGE_DIR,
};

let tempDir: string | null = null;

afterEach(async () => {
  process.env.APP_MODE = ORIGINAL_ENV.APP_MODE;
  process.env.PHOTO_STORAGE_PROVIDER = ORIGINAL_ENV.PHOTO_STORAGE_PROVIDER;
  process.env.PHOTO_STORAGE_DIR = ORIGINAL_ENV.PHOTO_STORAGE_DIR;
  if (tempDir) {
    await rm(tempDir, { recursive: true, force: true });
    tempDir = null;
  }
});

describe('media key validation and local photo storage', () => {
  it('validates media keys and blocks path traversal', () => {
    expect(parseMediaKey('demo/demo-123/photo.webp')).toEqual({
      scope: 'demo',
      yardId: 'demo-123',
      filename: 'photo.webp',
    });
    expect(parseMediaKey('yards/yard_1/shot.jpg')).toEqual({
      scope: 'yards',
      yardId: 'yard_1',
      filename: 'shot.jpg',
    });
    expect(parseMediaKey('../etc/passwd')).toBeNull();
    expect(parseMediaKey('demo/yard/../secret.jpg')).toBeNull();
    expect(parseMediaKey('/demo/yard/photo.jpg')).toBeNull();
    expect(parseMediaKey('other/yard/photo.jpg')).toBeNull();
  });

  it('writes and reads photos on local disk in self-hosted mode', async () => {
    tempDir = await mkdtemp(path.join(os.tmpdir(), 'yardpass-photos-'));
    process.env.APP_MODE = 'self-hosted';
    process.env.PHOTO_STORAGE_PROVIDER = 'local';
    process.env.PHOTO_STORAGE_DIR = tempDir;

    const payload = Buffer.from('fake-webp-bytes');
    const key = 'yards/yard-primary/123-front-abc.webp';
    const uploaded = await uploadPhoto({
      key,
      buffer: payload,
      contentType: 'image/webp',
    });

    expect(uploaded.storage).toBe('local');
    expect(uploaded.url).toBe(`/api/media?key=${encodeURIComponent(key)}`);

    const readBack = await readPhoto(key);
    expect(readBack).not.toBeNull();
    expect(readBack?.contentType).toBe('image/webp');
    expect(readBack?.buffer.equals(payload)).toBe(true);
  });
});
