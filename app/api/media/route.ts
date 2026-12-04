import { NextRequest, NextResponse } from 'next/server';
import { getPhotoFromR2, isR2Configured } from '@/lib/r2-storage';
export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  if (!isR2Configured()) {
    return NextResponse.json({ error: 'R2 storage is not configured' }, { status: 503 });
  }

  const key = request.nextUrl.searchParams.get('key')?.trim();
  if (!key || key.includes('..') || !/^[a-zA-Z0-9_\-\/.]+$/.test(key)) {
    return NextResponse.json({ error: 'Invalid or missing key parameter' }, { status: 400 });
  }

  try {
    const photo = await getPhotoFromR2(key);
    if (!photo.body) {
      return NextResponse.json({ error: 'Photo not found' }, { status: 404 });
    }

    const stream = photo.body as unknown as {
      transformToByteArray?: () => Promise<Uint8Array>;
    };

    if (typeof stream.transformToByteArray === 'function') {
      const bytes = await stream.transformToByteArray();
      const buffer = Buffer.from(bytes);
      return new Response(buffer as unknown as BodyInit, {
        status: 200,
        headers: {
          'Content-Type': photo.contentType,
          'Cache-Control': 'public, max-age=31536000, immutable',
          'Content-Length': String(buffer.length),
        },
      });
    }

    const arrayBuffer = await new Response(photo.body as unknown as BodyInit).arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    return new Response(buffer as unknown as BodyInit, {
      status: 200,
      headers: {
        'Content-Type': photo.contentType,
        'Cache-Control': 'public, max-age=31536000, immutable',
        'Content-Length': String(buffer.length),
      },
    });
  } catch (error: unknown) {
    console.error('Failed to retrieve photo from R2:', error);
    return NextResponse.json({ error: 'Failed to retrieve photo' }, { status: 404 });
  }
}
