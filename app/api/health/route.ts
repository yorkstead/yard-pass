import { NextResponse } from 'next/server';
import { getPool, isDatabaseConfigured } from '@/src/db';

export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        ok: false,
        configured: false,
        database: 'unconfigured',
        message: 'DATABASE_URL is not configured yet. Run neon deploy after signing in to Neon.',
      },
      { status: 503 }
    );
  }

  try {
    const pool = getPool();
    const result = await pool.query('SELECT 1 AS ok, current_database() AS db, now() AS server_time');
    const row = result.rows[0];
    return NextResponse.json({
      ok: true,
      configured: true,
      database: row.db,
      serverTime: row.server_time,
    });
  } catch (error) {
    console.error('Database health check failed:', error);
    return NextResponse.json(
      {
        ok: false,
        configured: true,
        error: 'Failed to connect to Neon Postgres.',
      },
      { status: 503 }
    );
  }
}
