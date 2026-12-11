import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getRuntimeConfig } from '@/config/runtime';
import { isDatabaseConfigured } from '@/db';
import { getRequestYard } from '@/lib/demo-session';
import {
  getEffectivePhotoProvider,
  PhotoStorageUnavailableError,
  uploadPhoto,
} from '@/lib/photo-storage';
import { verifySessionToken } from '@/lib/server-auth';

export const runtime = 'nodejs';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
]);

const DataUrlUploadSchema = z.object({
  viewAngle: z.string().trim().max(32).optional(),
  dataUrl: z.string().startsWith('data:image/'),
});

export async function POST(request: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: 'Database not configured' }, { status: 503 });
  }

  try {
    const config = getRuntimeConfig();
    const yard = await getRequestYard(request);
    if (!yard) {
      const needsSession = config.isDemoMode && config.demoIsolation === 'per-visitor';
      return NextResponse.json(
        { error: needsSession ? 'Start a demo session first.' : 'Yard workspace not found.' },
        { status: needsSession ? 401 : 404 }
      );
    }

    const session = verifySessionToken(request.headers.get('authorization'));
    if ((yard.pilotModeEnabled || !config.isDemoMode) && (!session || session.yardId !== yard.id)) {
      return NextResponse.json({ error: 'Yard staff authentication required.' }, { status: 401 });
    }

    if (getEffectivePhotoProvider() === 'disabled') {
      return NextResponse.json(
        { error: 'Photo storage is disabled or unconfigured in this environment.' },
        { status: 503 }
      );
    }

    const maxFileSize = config.isDemoMode ? 5 * 1024 * 1024 : 10 * 1024 * 1024;
    const contentType = request.headers.get('content-type') || '';
    let buffer: Buffer;
    let mimeType = 'image/jpeg';
    let viewAngle = 'inspection';

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const file = formData.get('file');
      const rawAngle = formData.get('viewAngle');
      if (typeof rawAngle === 'string' && rawAngle.trim()) {
        viewAngle = rawAngle.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32) || 'inspection';
      }

      if (!file || !(file instanceof Blob)) {
        return NextResponse.json({ error: 'No image file provided in form data' }, { status: 400 });
      }

      if (file.size > maxFileSize) {
        return NextResponse.json(
          { error: `File size exceeds ${Math.round(maxFileSize / (1024 * 1024))}MB limit` },
          { status: 413 }
        );
      }

      mimeType = file.type || 'image/jpeg';
      buffer = Buffer.from(await file.arrayBuffer());
    } else {
      const rawBody: unknown = await request.json();
      const parsed = DataUrlUploadSchema.safeParse(rawBody);
      if (!parsed.success) {
        return NextResponse.json(
          { error: 'Valid image dataUrl or file is required' },
          { status: 400 }
        );
      }

      if (parsed.data.viewAngle) {
        viewAngle = parsed.data.viewAngle.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32) || 'inspection';
      }

      const match = parsed.data.dataUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
      if (!match) {
        return NextResponse.json({ error: 'Invalid data URL format' }, { status: 400 });
      }

      mimeType = match[1];
      buffer = Buffer.from(match[2], 'base64');

      if (buffer.length > maxFileSize) {
        return NextResponse.json(
          { error: `Image exceeds ${Math.round(maxFileSize / (1024 * 1024))}MB limit` },
          { status: 413 }
        );
      }
    }

    if (!ALLOWED_MIME_TYPES.has(mimeType)) {
      return NextResponse.json({ error: `Unsupported media type: ${mimeType}` }, { status: 415 });
    }

    const ext =
      mimeType === 'image/png'
        ? 'png'
        : mimeType === 'image/webp'
          ? 'webp'
          : mimeType === 'image/heic'
            ? 'heic'
            : mimeType === 'image/heif'
              ? 'heif'
              : 'jpg';
    const randomHex = crypto.randomBytes(8).toString('hex');
    const safeYard = yard.id.replace(/[^a-zA-Z0-9_-]/g, '_');
    const prefix = config.isDemoMode ? 'demo' : 'yards';
    const key = `${prefix}/${safeYard}/${Date.now()}-${viewAngle}-${randomHex}.${ext}`;

    const uploaded = await uploadPhoto({
      key,
      buffer,
      contentType: mimeType,
    });

    return NextResponse.json({
      success: true,
      storage: uploaded.storage,
      url: uploaded.url,
      key: uploaded.key,
      bytes: buffer.length,
    });
  } catch (error) {
    if (error instanceof PhotoStorageUnavailableError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    console.error('Upload processing failed:', error);
    return NextResponse.json({ error: 'Failed to process image upload' }, { status: 500 });
  }
}
