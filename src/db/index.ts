import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';

declare global {
  var _yardpassPgPool: Pool | undefined;
}

export function isDatabaseConfigured(): boolean {
  const url = process.env.DATABASE_URL?.trim();
  return Boolean(url && url.startsWith('postgres') && !url.includes('ep-sample-pooler'));
}

export function getPool(): Pool {
  if (!global._yardpassPgPool) {
    const connectionString = process.env.DATABASE_URL?.trim();
    if (!connectionString || !connectionString.startsWith('postgres')) {
      throw new Error('DATABASE_URL environment variable is missing or invalid.');
    }

    global._yardpassPgPool = new Pool({
      connectionString,
      max: process.env.VERCEL ? 5 : 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
    });

    global._yardpassPgPool.on('error', (err) => {
      console.error('Unexpected error on idle Neon Postgres client:', err);
    });
  }
  return global._yardpassPgPool;
}

export function getDb(): NodePgDatabase<typeof schema> {
  return drizzle(getPool(), { schema });
}
