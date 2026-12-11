import { sql } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { getRuntimeConfig } from '@/config/runtime';
import { getDb, isDatabaseConfigured } from '@/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  const config = getRuntimeConfig();

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        ok: false,
        configured: false,
        driver: config.dbDriver,
        mode: config.appMode,
      },
      { status: 503 }
    );
  }

  try {
    const db = getDb();
    await db.execute(sql`SELECT 1 AS ok`);
    return NextResponse.json({
      ok: true,
      configured: true,
      driver: config.dbDriver,
      mode: config.appMode,
    });
  } catch (error) {
    console.error('Database health check failed:', error);
    return NextResponse.json(
      {
        ok: false,
        configured: true,
        driver: config.dbDriver,
      },
      { status: 503 }
    );
  }
}
