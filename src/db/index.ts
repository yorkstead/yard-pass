import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { parseEnv } from '@neon/env';
import neonConfig from '../../neon';
import * as schema from './schema';

declare global {
  var _yardpassPgPool: Pool | undefined;
}

export function isDatabaseConfigured(): boolean {
  const url = process.env.DATABASE_URL;
  return Boolean(url && url.startsWith('postgres') && !url.includes('ep-sample-pooler'));
}

export function getPool(): Pool {
  if (!global._yardpassPgPool) {
    // Validate DATABASE_URL through @neon/env against neon.ts
    const { postgres } = parseEnv(neonConfig, ['DATABASE_URL']);

    global._yardpassPgPool = new Pool({
      connectionString: postgres.databaseUrl,
      max: 10,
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
