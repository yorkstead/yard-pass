import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { getRuntimeConfig, type PhotoStorageProvider } from '@/config/runtime';
import { getPhotoFromR2, isR2Configured, uploadPhotoToR2 } from './r2-storage';

export class PhotoStorageUnavailableError extends Error {
  constructor(message = 'Photo storage is not configured for this environment.') {
    super(message);
    this.name = 'PhotoStorageUnavailableError';
  }
}

export interface ParsedMediaKey {
  scope: 'demo' | 'yards';
  yardId: string;
  filename: string;
}

const MEDIA_KEY_PATTERN = /^(demo|yards)\/([a-zA-Z0-9_-]+)\/([a-zA-Z0-9_.-]+)$/;

export function parseMediaKey(key: string | null | undefined): ParsedMediaKey | null {
  if (!key) return null;
  const trimmed = key.trim();
  if (!trimmed || trimmed.includes('..') || trimmed.startsWith('/')) {
    return null;
  }
  const match = trimmed.match(MEDIA_KEY_PATTERN);
  if (!match) return null;
  return {
    scope: match[1] as 'demo' | 'yards',
    yardId: match[2],
    filename: match[3],
  };
}

function inferContentTypeFromKey(key: string): string {
  const ext = path.extname(key).toLowerCase();
  if (ext === '.png') return 'image/png';
  if (ext === '.webp') return 'image/webp';
  if (ext === '.heic') return 'image/heic';
  if (ext === '.heif') return 'image/heif';
  return 'image/jpeg';
}

function resolveSafeLocalPath(baseDir: string, key: string): string {
  const root = path.resolve(baseDir);
  const target = path.resolve(root, key);
  if (!target.startsWith(`${root}${path.sep}`)) {
    throw new Error('Invalid local photo storage path.');
  }
  return target;
}

export function getEffectivePhotoProvider(): PhotoStorageProvider {
  const config = getRuntimeConfig();
  if (config.photoStorageProvider === 'r2' && !isR2Configured()) {
    return 'disabled';
  }
  return config.photoStorageProvider;
}

export async function uploadPhoto({
  key,
  buffer,
  contentType,
}: {
  key: string;
  buffer: Buffer;
  contentType: string;
}): Promise<{ url: string; key: string; storage: PhotoStorageProvider }> {
  const parsed = parseMediaKey(key);
  if (!parsed) {
    throw new Error('Invalid media key.');
  }

  const config = getRuntimeConfig();
  const provider = getEffectivePhotoProvider();

  if (provider === 'disabled') {
    throw new PhotoStorageUnavailableError();
  }

  if (provider === 'local') {
    const targetPath = resolveSafeLocalPath(config.photoStorageDir, key);
    await mkdir(path.dirname(targetPath), { recursive: true });
    await writeFile(targetPath, buffer);
    return {
      url: `/api/media?key=${encodeURIComponent(key)}`,
      key,
      storage: 'local',
    };
  }

  await uploadPhotoToR2({ key, buffer, contentType });
  return {
    url: `/api/media?key=${encodeURIComponent(key)}`,
    key,
    storage: 'r2',
  };
}

export async function readPhoto(
  key: string
): Promise<{ buffer: Buffer; contentType: string } | null> {
  const parsed = parseMediaKey(key);
  if (!parsed) return null;

  const config = getRuntimeConfig();
  const provider = getEffectivePhotoProvider();

  if (provider === 'disabled') {
    return null;
  }

  if (provider === 'local') {
    try {
      const targetPath = resolveSafeLocalPath(config.photoStorageDir, key);
      const buffer = await readFile(targetPath);
      return {
        buffer,
        contentType: inferContentTypeFromKey(key),
      };
    } catch {
      return null;
    }
  }

  try {
    const photo = await getPhotoFromR2(key);
    if (!photo.body) return null;

    const stream = photo.body as unknown as {
      transformToByteArray?: () => Promise<Uint8Array>;
    };

    if (typeof stream.transformToByteArray === 'function') {
      const bytes = await stream.transformToByteArray();
      return {
        buffer: Buffer.from(bytes),
        contentType: photo.contentType,
      };
    }

    const arrayBuffer = await new Response(photo.body as unknown as BodyInit).arrayBuffer();
    return {
      buffer: Buffer.from(arrayBuffer),
      contentType: photo.contentType,
    };
  } catch {
    return null;
  }
}
