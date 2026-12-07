import { NextResponse } from 'next/server';
import { getCheckIn } from '@/lib/db/repo/check-ins';
import { buildCustomerView } from '@/lib/db/repo/customer-view';
import { resolveSignToken } from '@/lib/db/repo/sign-links';
import { getPhotoStorage } from '@/lib/storage';
import { decodeDataUrlPng, signatureKey } from '@/lib/storage/photo-storage';

/**
 * The customer view for one sign link.
 * An expired, revoked or unknown token reveals nothing.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const link = await resolveSignToken(token);
  if (!link) {
    return NextResponse.json({ error: 'This sign-off link is no longer valid.' }, { status: 404 });
  }

  const checkIn = await getCheckIn(link.tenant_id, link.check_in_id);
  if (!checkIn) {
    return NextResponse.json({ error: 'This sign-off link is no longer valid.' }, { status: 404 });
  }

  const view = await buildCustomerView(link.tenant_id, checkIn.id, token, link.expires_at);
  return NextResponse.json(view);
}

/** One decision per link: sign or dispute. */
export async function POST(request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const link = await resolveSignToken(token);
  if (!link) {
    return NextResponse.json({ error: 'This sign-off link is no longer valid.' }, { status: 404 });
  }

  const checkIn = await getCheckIn(link.tenant_id, link.check_in_id);
  if (!checkIn) {
    return NextResponse.json({ error: 'This sign-off link is no longer valid.' }, { status: 404 });
  }
  if (checkIn.status === 'signed' || checkIn.status === 'disputed') {
    return NextResponse.json(
      { error: 'A decision was already recorded for this return.' },
      { status: 409 }
    );
  }

  const body = await request.json();
  const decision = body.decision === 'disputed' ? 'disputed' : 'signed';
  const signedBy = String(body.signedBy ?? '').trim();
  const note = String(body.note ?? '').trim();

  if (!signedBy) {
    return NextResponse.json({ error: 'Please enter your full name.' }, { status: 400 });
  }
  if (decision === 'disputed' && !note) {
    return NextResponse.json(
      { error: 'Please tell the yard what you disagree with.' },
      { status: 400 }
    );
  }

  let signaturePath: string | null = null;
  if (decision === 'signed') {
    const bytes = decodeDataUrlPng(String(body.signatureDataUrl ?? ''));
    if (!bytes || bytes.byteLength === 0) {
      return NextResponse.json({ error: 'Please sign before approving.' }, { status: 400 });
    }

    const storage = getPhotoStorage();
    signaturePath = signatureKey(link.tenant_id, checkIn.id);
    await storage.put(signaturePath, bytes, 'image/png');
  }

  const { recordCustomerDecision } = await import('@/lib/db/repo/check-ins');
  const recorded = await recordCustomerDecision({
    tenantId: link.tenant_id,
    checkIn,
    decision,
    signedBy,
    note,
    signaturePath,
  });

  if (!recorded) {
    return NextResponse.json(
      { error: 'A decision was already recorded for this return.' },
      { status: 409 }
    );
  }

  return NextResponse.json({ ok: true, decision });
}
