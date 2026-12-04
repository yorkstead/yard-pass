import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { isR2Configured, uploadPhotoToR2 } from '@/lib/r2-storage';

export const runtime = 'nodejs';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
  'image/svg+xml',
]);

const MAX_FILE_SIZE = 25 * 1024 * 1024; // 25MB

export async function POST(request: NextRequest) {
  try {
    const contentType = request.headers.get('content-type') || '';
    let buffer: Buffer;
    let mimeType = 'image/jpeg';
    let yardId = 'yard-denver-west';
    let viewAngle = 'inspection';

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const file = formData.get('file');
      yardId = (formData.get('yardId') as string)?.trim() || yardId;
      viewAngle = (formData.get('viewAngle') as string)?.trim() || viewAngle;

      if (!file || !(file instanceof Blob)) {
        return NextResponse.json({ error: 'No image file provided in form data' }, { status: 400 });
      }

      if (file.size > MAX_FILE_SIZE) {
        return NextResponse.json({ error: 'File size exceeds 25MB limit' }, { status: 413 });
      }

      mimeType = file.type || 'image/jpeg';
      const arrayBuffer = await file.arrayBuffer();
      buffer = Buffer.from(arrayBuffer);
    } else {
      const body = await request.json();
      yardId = typeof body.yardId === 'string' && body.yardId.trim() ? body.yardId.trim() : yardId;
      viewAngle = typeof body.viewAngle === 'string' && body.viewAngle.trim() ? body.viewAngle.trim() : viewAngle;

      if (typeof body.dataUrl !== 'string' || !body.dataUrl.startsWith('data:image/')) {
        return NextResponse.json({ error: 'Valid image dataUrl or file is required' }, { status: 400 });
      }

      const match = body.dataUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
      if (!match) {
        return NextResponse.json({ error: 'Invalid data URL format' }, { status: 400 });
      }

      mimeType = match[1];
      buffer = Buffer.from(match[2], 'base64');

      if (buffer.length > MAX_FILE_SIZE) {
        return NextResponse.json({ error: 'Image exceeds 25MB limit' }, { status: 413 });
      }
    }

    if (!ALLOWED_MIME_TYPES.has(mimeType)) {
      return NextResponse.json({ error: `Unsupported media type: ${mimeType}` }, { status: 415 });
    }

    const ext = mimeType === 'image/png' ? 'png' : mimeType === 'image/webp' ? 'webp' : 'jpg';
    const randomHex = crypto.randomBytes(8).toString('hex');
    const safeYard = yardId.replace(/[^a-zA-Z0-9_-]/g, '_');
    const key = `yards/${safeYard}/${Date.now()}-${viewAngle}-${randomHex}.${ext}`;

    if (isR2Configured()) {
      const { url } = await uploadPhotoToR2({
        key,
        buffer,
        contentType: mimeType,
      });

      return NextResponse.json({
        success: true,
        storage: 'r2',
        url,
        key,
        bytes: buffer.length,
      });
    }

    // Graceful fallback if R2 keys are temporarily unconfigured
    const fallbackDataUrl = `data:${mimeType};base64,${buffer.toString('base64')}`;
    return NextResponse.json({
      success: true,
      storage: 'fallback',
      url: fallbackDataUrl,
      key,
      bytes: buffer.length,
    });
  } catch (error) {
    console.error('Upload processing failed:', error);
    return NextResponse.json({ error: 'Failed to process image upload' }, { status: 500 });
  }
}
