import { NextResponse } from 'next/server';
import { NotAuthenticatedError, requireSession } from '@/lib/auth/guards';
import { getCheckIn, recordCustomerDecision } from '@/lib/db/repo/check-ins';
import { getPhotoStorage } from '@/lib/storage';
import { decodeDataUrlPng, signatureKey } from '@/lib/storage/photo-storage';

/**
 * On-glass sign-off: the contractor signs on the attendant's device.
 * A name and a drawn signature are both required.
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireSession();
    const { id } = await params;

    const checkIn = await getCheckIn(session.tenantId, id);
    if (!checkIn) return NextResponse.json({ error: 'Not found.' }, { status: 404 });
    if (checkIn.status === 'signed' || checkIn.status === 'disputed') {
      return NextResponse.json(
        { error: 'This return is already signed and cannot be changed.' },
        { status: 409 }
      );
    }

    const body = await request.json();
    const signedBy = String(body.signedBy ?? '').trim();
    const signatureDataUrl = String(body.signatureDataUrl ?? '');

    if (!signedBy) {
      return NextResponse.json({ error: 'The signer name is required.' }, { status: 400 });
    }

    const bytes = decodeDataUrlPng(signatureDataUrl);
    if (!bytes || bytes.byteLength === 0) {
      return NextResponse.json(
        { error: 'A drawn signature is required before this return can close.' },
        { status: 400 }
      );
    }

    const storage = getPhotoStorage();
    const key = signatureKey(session.tenantId, checkIn.id);
    await storage.put(key, bytes, 'image/png');

    const recorded = await recordCustomerDecision({
      tenantId: session.tenantId,
      checkIn,
      decision: 'signed',
      signedBy,
      note: String(body.note ?? ''),
      signaturePath: key,
      actorType: 'staff',
    });

    if (!recorded) {
      return NextResponse.json(
        { error: 'This return was already decided. Reload to see the current state.' },
        { status: 409 }
      );
    }

    return NextResponse.json({ ok: true, signedAt: new Date().toISOString() });
  } catch (error) {
    if (error instanceof NotAuthenticatedError) {
      return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
    }
    const message = error instanceof Error ? error.message : 'Could not record the signature.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
