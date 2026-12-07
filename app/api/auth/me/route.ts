import { NextResponse } from 'next/server';
import { currentSession } from '@/lib/auth/session';
import { getTenantById } from '@/lib/db/repo/tenants';

export async function GET() {
  const session = await currentSession();
  if (!session) return NextResponse.json({ user: null }, { status: 401 });

  const tenant = await getTenantById(session.tenantId);

  return NextResponse.json({
    user: {
      email: session.email,
      displayName: session.displayName,
      role: session.role,
      tenantId: session.tenantId,
      tenantName: tenant?.name ?? '',
      tenantCompany: tenant?.companyName ?? '',
      gateLabel: tenant?.gateLabel ?? 'Yard Gate 1',
      timeZone: tenant?.timeZone ?? 'America/Denver',
    },
  });
}
