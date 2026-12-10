import { NextResponse } from 'next/server';
import { assertRuntimeEnvironment, getRuntimeMode } from '@/lib/runtime-mode';

export const dynamic = 'force-dynamic';

export async function GET() {
  assertRuntimeEnvironment();
  return NextResponse.json(
    { mode: getRuntimeMode() },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

