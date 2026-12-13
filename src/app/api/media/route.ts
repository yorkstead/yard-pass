import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { getRuntimeConfig } from '@/config/runtime';
import { getDb, isDatabaseConfigured } from '@/db';
import { returnCheckIns } from '@/db/schema';
import { getRequestYard } from '@/lib/demo-session';
import { getEffectivePhotoProvider, parseMediaKey, readPhoto } from '@/lib/photo-storage';
import { verifyMediaReadSignature } from '@/lib/photo-validation';
import { readStaffSession } from '@/lib/auth/session';
import { verifySessionToken } from '@/lib/server-auth';

export const runtime = 'nodejs';

async function isAuthorizedByCheckInToken(
  token: string,
  yardId: string,
  key: string
): Promise<boolean> {
  if (!isDatabaseConfigured()) return false;
  const db = getDb();
  const [checkIn] = await db
    .select({
      yardId: returnCheckIns.yardId,
      photosJson: returnCheckIns.photosJson,
    })
    .from(returnCheckIns)
    .where(eq(returnCheckIns.accessToken, token))
    .limit(1);

  if (!checkIn || checkIn.yardId !== yardId) return false;
  return checkIn.photosJson.some(
    (p) => p.url.includes(encodeURIComponent(key)) || p.url.includes(key)
  );
}

export async function GET(request: NextRequest) {
  if (getEffectivePhotoProvider() === 'disabled') {
    return NextResponse.json({ error: 'Photo storage is not configured' }, { status: 503 });
  }

  const rawKey = request.nextUrl.searchParams.get('key');
  const parsed = parseMediaKey(rawKey);
  if (!parsed || !rawKey) {
    return NextResponse.json({ error: 'Invalid or missing key parameter' }, { status: 400 });
  }

  const config = getRuntimeConfig();
  const tokenParam = request.nextUrl.searchParams.get('token')?.trim();
  const expParam = request.nextUrl.searchParams.get('exp');
  const sigParam = request.nextUrl.searchParams.get('sig');
  const session = verifySessionToken(request.headers.get('authorization'));
  const staffSession = await readStaffSession(request).catch(() => null);
  const requestYard = await getRequestYard(request);

  let authorized = false;

  if (verifyMediaReadSignature(rawKey.trim(), expParam, sigParam)) {
    authorized = true;
  } else if (tokenParam && (await isAuthorizedByCheckInToken(tokenParam, parsed.yardId, rawKey.trim()))) {
    authorized = true;
  } else if (config.isDemoMode) {
    authorized = Boolean(requestYard && requestYard.id === parsed.yardId);
  } else {
    authorized = Boolean(
      (staffSession && staffSession.yardId === parsed.yardId) ||
        (requestYard &&
          requestYard.id === parsed.yardId &&
          session &&
          session.yardId === parsed.yardId)
    );
  }

  if (!authorized) {
    return NextResponse.json({ error: 'Unauthorized media access' }, { status: 403 });
  }

  const photo = await readPhoto(rawKey.trim());
  if (!photo) {
    return NextResponse.json({ error: 'Photo not found' }, { status: 404 });
  }

  return new Response(new Uint8Array(photo.buffer), {
    status: 200,
    headers: {
      'Content-Type': photo.contentType,
      'Cache-Control': 'private, max-age=3600',
      'X-Content-Type-Options': 'nosniff',
      'Content-Length': String(photo.buffer.length),
    },
  });
}
