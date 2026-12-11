import { NextResponse } from 'next/server';
import { getRuntimeConfig } from '@/config/runtime';

export const dynamic = 'force-dynamic';

export async function GET() {
  const config = getRuntimeConfig();
  return NextResponse.json(
    {
      appMode: config.appMode,
      isDemoMode: config.isDemoMode,
      demoIsolation: config.demoIsolation,
      photoStorageProvider: config.photoStorageProvider,
      enableOfflineShell: config.enableOfflineShell,
      branding: config.branding,
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
