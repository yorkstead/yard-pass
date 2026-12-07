import 'server-only';

import { createHash, createHmac } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { PhotoStorage, StoredObject } from './photo-storage';

/**
 * Private disk storage for local development and tests.
 * Files live outside `public/`, so nothing is served without a signed URL.
 */
export class LocalPhotoStorage implements PhotoStorage {
  private readonly root: string;
  private readonly signingKey: string;

  constructor(root: string, signingKey?: string) {
    this.root = root;
    this.signingKey =
      signingKey ??
      process.env.LOCAL_PHOTO_SIGNING_KEY ??
      'yardpass-local-photo-signing-key';
  }

  static fromEnv(): LocalPhotoStorage {
    const root = process.env.LOCAL_PHOTO_DIR ?? path.join(process.cwd(), '.data', 'photos');
    return new LocalPhotoStorage(root);
  }

  private resolve(key: string): string {
    const target = path.resolve(this.root, key);
    if (!target.startsWith(path.resolve(this.root) + path.sep)) {
      throw new Error('Invalid storage key.');
    }
    return target;
  }

  async put(key: string, body: Buffer, contentType: string): Promise<StoredObject> {
    const target = this.resolve(key);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, body);
    return {
      key,
      byteSize: body.byteLength,
      contentType,
      sha256: createHash('sha256').update(body).digest('hex'),
    };
  }

  /** A short-lived signed URL. The file itself is never public. */
  async signedReadUrl(key: string, expiresInSeconds: number): Promise<string> {
    const expires = Math.floor(Date.now() / 1000) + expiresInSeconds;
    const signature = this.sign(key, expires);
    const params = new URLSearchParams({ key, exp: String(expires), sig: signature });
    return `/api/photos/local?${params.toString()}`;
  }

  sign(key: string, expires: number): string {
    return createHmac('sha256', this.signingKey)
      .update(`${key}:${expires}`)
      .digest('base64url');
  }

  verify(key: string, expires: number, signature: string): boolean {
    if (!Number.isFinite(expires) || expires * 1000 < Date.now()) return false;
    const expected = this.sign(key, expires);
    if (expected.length !== signature.length) return false;
    return createHash('sha256')
      .update(expected)
      .digest('hex') === createHash('sha256').update(signature).digest('hex');
  }

  async read(key: string): Promise<Buffer> {
    return readFile(this.resolve(key));
  }

  async delete(key: string): Promise<void> {
    await rm(this.resolve(key), { force: true });
  }
}
