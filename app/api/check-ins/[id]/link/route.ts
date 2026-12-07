import { NextResponse } from 'next/server';
import { NotAuthenticatedError, requireSession } from '@/lib/auth/guards';
import { getCheckIn } from '@/lib/db/repo/check-ins';
import { activeSignLink, issueSignLink, revokeSignLink } from '@/lib/db/repo/sign-links';

const BASE_URL = process.env.YARDPASS_PUBLIC_URL ?? 'http://localhost:3000';

/** Issue a fresh customer sign-off link for this return. */
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireSession();
    const { id } = await params;

    const checkIn = await getCheckIn(session.tenantId, id);
    if (!checkIn) return NextResponse.json({ error: 'Not found.' }, { status: 404 });
    if (checkIn.status === 'signed' || checkIn.status === 'disputed') {
      return NextResponse.json(
        { error: 'This return is already decided and its link cannot be reissued.' },
        { status: 409 }
      );
    }

    const issued = await issueSignLink(session.tenantId, session.userId, checkIn.id);

    return NextResponse.json({
      id: issued.id,
      token: issued.token,
      url: `${BASE_URL}/sign/${issued.token}`,
      expiresAt: issued.expiresAt.toISOString(),
    });
  } catch (error) {
    if (error instanceof NotAuthenticatedError) {
      return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
    }
    const message = error instanceof Error ? error.message : 'Could not create the link.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

/** Revoke the live link. The customer sees nothing after this. */
export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireSession();
    const { id } = await params;

    const checkIn = await getCheckIn(session.tenantId, id);
    if (!checkIn) return NextResponse.json({ error: 'Not found.' }, { status: 404 });

    await revokeSignLink(session.tenantId, checkIn.id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof NotAuthenticatedError) {
      return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
    }
    throw error;
  }
}

/** The current link state, so staff can see whether a link is still live. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireSession();
    const { id } = await params;

    const checkIn = await getCheckIn(session.tenantId, id);
    if (!checkIn) return NextResponse.json({ error: 'Not found.' }, { status: 404 });

    const link = await activeSignLink(session.tenantId, checkIn.id);
    return NextResponse.json({
      link: link ? { id: link.id, expiresAt: link.expires_at.toISOString() } : null,
    });
  } catch (error) {
    if (error instanceof NotAuthenticatedError) {
      return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
    }
    throw error;
  }
}
