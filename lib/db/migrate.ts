import 'server-only';

import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { query, withTransaction } from './client';

const MIGRATIONS_DIR = path.join(process.cwd(), 'lib', 'db', 'migrations');

async function ensureMigrationsTable(): Promise<void> {
  await query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version text PRIMARY KEY,
      applied_at timestamptz NOT NULL DEFAULT now()
    )
  `);
}

export async function runMigrations(): Promise<string[]> {
  await ensureMigrationsTable();

  const files = (await readdir(MIGRATIONS_DIR)).filter((file) => file.endsWith('.sql')).sort();
  const applied = new Set(
    (await query<{ version: string }>('SELECT version FROM schema_migrations')).map((row) => row.version)
  );

  const ran: string[] = [];

  for (const file of files) {
    if (applied.has(file)) continue;

    const sql = await readFile(path.join(MIGRATIONS_DIR, file), 'utf8');
    await withTransaction(async (client) => {
      await client.query(sql);
      await client.query('INSERT INTO schema_migrations (version) VALUES ($1)', [file]);
    });
    ran.push(file);
  }

  return ran;
}
