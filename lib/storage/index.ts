import 'server-only';

import { getRuntimeMode } from '@/lib/runtime';
import { LocalPhotoStorage } from './local';
import { S3PhotoStorage } from './s3';
import type { PhotoStorage } from './photo-storage';

let storage: PhotoStorage | null = null;

/**
 * Photo storage driver.
 *
 * Pilot and hosted demo use private S3-compatible object storage. Local
 * development falls back to a private directory outside `public/`.
 */
export function getPhotoStorage(): PhotoStorage {
  if (storage) return storage;

  const mode = getRuntimeMode();
  const useS3 = Boolean(process.env.S3_BUCKET);

  if (mode === 'pilot' && !useS3) {
    throw new Error('S3_BUCKET is required in pilot mode.');
  }

  storage = useS3 ? S3PhotoStorage.fromEnv() : LocalPhotoStorage.fromEnv();
  return storage;
}

export function resetPhotoStorageForTests(): void {
  storage = null;
}
