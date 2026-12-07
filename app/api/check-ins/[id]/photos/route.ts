import { NextResponse } from 'next/server';
import { NotAuthenticatedError, requireSession } from '@/lib/auth/guards';
import { attachPhoto, getCheckIn, listPhotos, mapPhotos } from '@/lib/db/repo/check-ins';
import { getPhotoStorage } from '@/lib/storage';
import {
  ALLOWED_PHOTO_TYPES,
  MAX_PHOTO_BYTES,
  extensionForContentType,
  photoKey,
  sniffImageContentType,
} from '@/lib/storage/photo-storage';
import type { ViewAngle } from '@/lib/domain/types';

const VIEW_ANGLES: ViewAngle[] = ['front', 'cab', 'tracks', 'rear'];

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireSession();
    const { id } = await params;
    const checkIn = await getCheckIn(session.tenantId, id);
    if (!checkIn) return NextResponse.json({ error: 'Not found.' }, { status: 404 });

    return NextResponse.json({ photos: await mapPhotos(session.tenantId, checkIn.id) });
  } catch (error) {
    if (error instanceof NotAuthenticatedError) {
      return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
    }
    throw error;
  }
}

/**
 * Attach a photo taken for this return. Photos are private: they are written to
 * private storage and only reachable through a short-lived signed URL.
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireSession();
    const { id } = await params;

    const checkIn = await getCheckIn(session.tenantId, id);
    if (!checkIn) return NextResponse.json({ error: 'Not found.' }, { status: 404 });
    if (checkIn.status === 'signed' || checkIn.status === 'disputed') {
      return NextResponse.json(
        { error: 'This return is signed and cannot be changed.' },
        { status: 409 }
      );
    }

    const form = await request.formData();
    const file = form.get('file');
    const viewAngle = String(form.get('viewAngle') ?? '') as ViewAngle;
    const label = String(form.get('label') ?? '').trim();
    const capturedAtRaw = String(form.get('capturedAt') ?? '');

    if (!VIEW_ANGLES.includes(viewAngle)) {
      return NextResponse.json({ error: 'Unknown photo angle.' }, { status: 400 });
    }
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'A photo file is required.' }, { status: 400 });
    }
    if (file.size > MAX_PHOTO_BYTES) {
      return NextResponse.json(
        { error: 'Photos must be 1 MB or smaller.' },
        { status: 400 }
      );
    }
    if (!ALLOWED_PHOTO_TYPES.includes(file.type as (typeof ALLOWED_PHOTO_TYPES)[number])) {
      return NextResponse.json(
        { error: 'Photos must be JPEG, PNG or WebP.' },
        { status: 400 }
      );
    }

    const bytes = Buffer.from(await file.arrayBuffer());
    const sniffed = sniffImageContentType(bytes);
    if (!sniffed || sniffed !== file.type) {
      return NextResponse.json({ error: 'That file is not a readable photo.' }, { status: 400 });
    }

    const storage = getPhotoStorage();
    const key = photoKey(session.tenantId, checkIn.id, viewAngle, extensionForContentType(sniffed));
    const stored = await storage.put(key, bytes, sniffed);

    const capturedAt = capturedAtRaw ? new Date(capturedAtRaw) : new Date();
    const result = await attachPhoto({
      tenantId: session.tenantId,
      checkInId: checkIn.id,
      viewAngle,
      label: label || viewAngle,
      storageKey: stored.key,
      mimeType: stored.contentType,
      byteSize: stored.byteSize,
      sha256: stored.sha256,
      capturedAt: Number.isNaN(capturedAt.getTime()) ? new Date() : capturedAt,
      userId: session.userId,
    });

    if (result.replacedStorageKey) {
      await storage.delete(result.replacedStorageKey).catch(() => undefined);
    }

    return NextResponse.json({ id: result.id, sha256: stored.sha256 }, { status: 201 });
  } catch (error) {
    if (error instanceof NotAuthenticatedError) {
      return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
    }
    const message = error instanceof Error ? error.message : 'Could not save the photo.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireSession();
    const { id } = await params;
    const checkIn = await getCheckIn(session.tenantId, id);
    if (!checkIn) return NextResponse.json({ error: 'Not found.' }, { status: 404 });
    if (checkIn.status === 'signed' || checkIn.status === 'disputed') {
      return NextResponse.json(
        { error: 'This return is signed and cannot be changed.' },
        { status: 409 }
      );
    }

    const photoId = new URL(request.url).searchParams.get('photoId');
    if (!photoId) return NextResponse.json({ error: 'photoId is required.' }, { status: 400 });

    const photos = await listPhotos(session.tenantId, checkIn.id);
    const target = photos.find((photo) => photo.id === photoId);
    if (!target) return NextResponse.json({ error: 'Not found.' }, { status: 404 });

    const storage = getPhotoStorage();
    await storage.delete(target.storage_key).catch(() => undefined);
    const { removePhoto } = await import('@/lib/db/repo/check-ins');
    await removePhoto(session.tenantId, photoId);

    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof NotAuthenticatedError) {
      return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
    }
    throw error;
  }
}
