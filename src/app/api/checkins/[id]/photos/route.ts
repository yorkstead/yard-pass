import { randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { getRuntimeConfig } from '@/config/runtime';
import { getDb, isDatabaseConfigured } from '@/db';
import { photos } from '@/db/schema';
import { getScopedCheckIn, listScopedCheckInPhotos } from '@/db/scoped';
import { requireStaffSession } from '@/lib/auth/guards';
import { getEffectivePhotoProvider, uploadPhoto } from '@/lib/photo-storage';
import {
  MAX_PHOTO_BYTES,
  sha256Hex,
  signMediaReadUrl,
  sniffImageContentType,
} from '@/lib/photo-validation';

const NO_STORE = { 'Cache-Control': 'private, no-store' };

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: 'Database not configured' }, { status: 503 });
  }
  const auth = await requireStaffSession(request);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const checkIn = await getScopedCheckIn(id, auth.session.yardId);
  if (!checkIn) {
    return NextResponse.json({ error: 'Check-in not found' }, { status: 404, headers: NO_STORE });
  }

  const rows = await listScopedCheckInPhotos(checkIn.id, auth.session.yardId);
  return NextResponse.json(
    {
      photos: rows.map((p) => ({
        id: p.id,
        viewAngle: p.viewAngle,
        contentType: p.contentType,
        byteSize: p.byteSize,
        sha256: p.sha256,
        capturedAt: p.capturedAt.toISOString(),
        url: signMediaReadUrl(p.storageKey),
      })),
    },
    { status: 200, headers: NO_STORE }
  );
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: 'Database not configured' }, { status: 503 });
  }
  const auth = await requireStaffSession(request);
  if (!auth.ok) return auth.response;

  const config = getRuntimeConfig();
  if (!config.isDemoMode && getEffectivePhotoProvider() === 'disabled') {
    return NextResponse.json(
      { error: 'Private photo storage must be configured in production.' },
      { status: 503, headers: NO_STORE }
    );
  }

  const { id } = await context.params;
  const checkIn = await getScopedCheckIn(id, auth.session.yardId);
  if (!checkIn) {
    return NextResponse.json({ error: 'Check-in not found' }, { status: 404, headers: NO_STORE });
  }
  if (checkIn.isLocked) {
    return NextResponse.json(
      { error: 'Locked check-ins cannot be modified.' },
      { status: 409, headers: NO_STORE }
    );
  }

  const form = await request.formData().catch(() => null);
  const file = form?.get('file');
  const viewAngle = String(form?.get('viewAngle') || 'front');
  if (!['front', 'cab', 'tracks', 'rear'].includes(viewAngle)) {
    return NextResponse.json({ error: 'Invalid viewAngle.' }, { status: 400 });
  }
  if (!file || typeof file === 'string' || typeof file.arrayBuffer !== 'function') {
    return NextResponse.json({ error: 'Multipart file required.' }, { status: 400 });
  }
  if (file.size > MAX_PHOTO_BYTES) {
    return NextResponse.json({ error: 'Photo exceeds 10 MB limit.' }, { status: 413 });
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  const contentType = sniffImageContentType(bytes);
  if (!contentType) {
    return NextResponse.json({ error: 'Photo must be JPEG, PNG, or WebP.' }, { status: 400 });
  }

  const photoId = randomUUID();
  const ext = contentType === 'image/png' ? 'png' : contentType === 'image/webp' ? 'webp' : 'jpg';
  const key = `yards/${auth.session.yardId}/${checkIn.id}-${photoId}.${ext}`;
  const stored = await uploadPhoto({
    key,
    buffer: bytes,
    contentType,
  });

  const sha256 = sha256Hex(bytes);
  const db = getDb();
  const [inserted] = await db
    .insert(photos)
    .values({
      id: photoId,
      yardId: auth.session.yardId,
      checkInId: checkIn.id,
      viewAngle,
      storageKey: stored.key,
      contentType,
      byteSize: bytes.length,
      sha256,
      uploadedByUserId: auth.session.userId,
    })
    .returning();

  return NextResponse.json(
    {
      photo: {
        id: inserted.id,
        viewAngle: inserted.viewAngle,
        contentType: inserted.contentType,
        byteSize: inserted.byteSize,
        sha256: inserted.sha256,
        url: signMediaReadUrl(inserted.storageKey),
      },
    },
    { status: 201, headers: NO_STORE }
  );
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: 'Database not configured' }, { status: 503 });
  }
  const auth = await requireStaffSession(request);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const checkIn = await getScopedCheckIn(id, auth.session.yardId);
  if (!checkIn) {
    return NextResponse.json({ error: 'Check-in not found' }, { status: 404, headers: NO_STORE });
  }
  if (checkIn.isLocked) {
    return NextResponse.json({ error: 'Locked check-ins cannot be modified.' }, { status: 409 });
  }

  const photoId = request.nextUrl.searchParams.get('photoId');
  if (!photoId) {
    return NextResponse.json({ error: 'photoId required' }, { status: 400 });
  }

  const db = getDb();
  const deleted = await db
    .delete(photos)
    .where(
      and(
        eq(photos.id, photoId),
        eq(photos.checkInId, checkIn.id),
        eq(photos.yardId, auth.session.yardId)
      )
    )
    .returning();

  if (deleted.length === 0) {
    return NextResponse.json({ error: 'Photo not found' }, { status: 404 });
  }
  return NextResponse.json({ ok: true }, { status: 200, headers: NO_STORE });
}
