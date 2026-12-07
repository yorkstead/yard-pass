import { NextResponse } from 'next/server';
import { LocalPhotoStorage } from '@/lib/storage/local';

/**
 * Serves private photos from the local disk driver.
 *
 * Only used when no object storage bucket is configured. The URL carries an
 * expiry and a signature, so a photo is never readable without a link the
 * server issued.
 */
export async function GET(request: Request) {
  if (process.env.S3_BUCKET) {
    return NextResponse.json({ error: 'Object storage is configured.' }, { status: 404 });
  }

  const url = new URL(request.url);
  const key = url.searchParams.get('key') ?? '';
  const expires = Number(url.searchParams.get('exp'));
  const signature = url.searchParams.get('sig') ?? '';

  if (!key || !signature) {
    return NextResponse.json({ error: 'Not found.' }, { status: 404 });
  }

  const storage = LocalPhotoStorage.fromEnv();
  if (!storage.verify(key, expires, signature)) {
    return NextResponse.json({ error: 'This photo link is no longer valid.' }, { status: 403 });
  }

  try {
    const bytes = await storage.read(key);
    return new NextResponse(new Uint8Array(bytes), {
      headers: {
        'Content-Type': key.endsWith('.png') ? 'image/png' : 'image/jpeg',
        'Cache-Control': 'private, max-age=240',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch {
    return NextResponse.json({ error: 'Not found.' }, { status: 404 });
  }
}
