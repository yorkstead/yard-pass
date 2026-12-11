import { Pool as NeonPool, neonConfig } from '@neondatabase/serverless';
import { drizzle as drizzleNeon, type NeonDatabase } from 'drizzle-orm/neon-serverless';
import { drizzle as drizzlePg, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool as PgPool } from 'pg';
import { getRuntimeConfig, type DbDriver } from '@/config/runtime';
import * as schema from './schema';

export type YardPassDb = NodePgDatabase<typeof schema> | NeonDatabase<typeof schema>;

interface CachedDbEntry {
  cacheKey: string;
  driver: DbDriver;
  pool: PgPool | NeonPool;
  db: YardPassDb;
}

declare global {
  var _yardpassDbCache: CachedDbEntry | undefined;
}

export function isDatabaseConfigured(): boolean {
  const url = process.env.DATABASE_URL?.trim();
  return Boolean(url && url.startsWith('postgres') && !url.includes('ep-sample-pooler'));
}

function getConnectionString(): string {
  const connectionString = process.env.DATABASE_URL?.trim();
  if (!connectionString || !connectionString.startsWith('postgres')) {
    throw new Error('DATABASE_URL environment variable is missing or invalid.');
  }
  return connectionString;
}

export function getDb(): YardPassDb {
  const { dbDriver } = getRuntimeConfig();
  const connectionString = getConnectionString();
  const cacheKey = `${dbDriver}:${connectionString}`;

  if (global._yardpassDbCache && global._yardpassDbCache.cacheKey === cacheKey) {
    return global._yardpassDbCache.db;
  }

  if (global._yardpassDbCache) {
    void global._yardpassDbCache.pool.end().catch(() => {});
    global._yardpassDbCache = undefined;
  }

  if (dbDriver === 'neon') {
    if (typeof WebSocket !== 'undefined') {
      neonConfig.webSocketConstructor = WebSocket;
    }
    const pool = new NeonPool({
      connectionString,
      max: process.env.VERCEL ? 5 : 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
    });
    const db = drizzleNeon(pool, { schema });
    global._yardpassDbCache = { cacheKey, driver: dbDriver, pool, db };
    return db;
  }

  const pool = new PgPool({
    connectionString,
    max: process.env.VERCEL ? 5 : 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
  });

  pool.on('error', (err) => {
    console.error('Unexpected error on idle Postgres client:', err);
  });

  const db = drizzlePg(pool, { schema });
  global._yardpassDbCache = { cacheKey, driver: dbDriver, pool, db };
  return db;
}

export async function closeDbPool(): Promise<void> {
  if (!global._yardpassDbCache) return;
  const entry = global._yardpassDbCache;
  global._yardpassDbCache = undefined;
  await entry.pool.end();
}
