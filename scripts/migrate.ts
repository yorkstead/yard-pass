import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Pool } from 'pg';

const drizzleDir = join(process.cwd(), 'drizzle');

function listMigrations(): string[] {
  return readdirSync(drizzleDir)
    .filter((name) => /^\d+_.+\.sql$/.test(name))
    .sort();
}

function checkMigrations(): void {
  const files = listMigrations();
  if (files.length < 2) {
    throw new Error(`Expected at least 2 migrations in drizzle/, found ${files.length}`);
  }
  const spec002 = files.find((f) => f.startsWith('0001_'));
  if (!spec002) {
    throw new Error('Missing 0001_* migration.');
  }
  const sqlText = readFileSync(join(drizzleDir, spec002), 'utf8');
  if (!/Rollback:/i.test(sqlText)) {
    throw new Error(`Migration ${spec002} must include a Rollback note.`);
  }
  console.log(`Migration plan valid (${files.length} files: ${files.join(', ')}).`);
}

async function applyMigrations(): Promise<void> {
  const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  if (!url) {
    throw new Error('DATABASE_URL or DATABASE_URL_UNPOOLED is required.');
  }
  const files = listMigrations();
  const pool = new Pool({ connectionString: url });
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS yardpass_schema_migrations (
        name TEXT PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    for (const file of files) {
      const existing = await pool.query(
        'SELECT name FROM yardpass_schema_migrations WHERE name = $1',
        [file]
      );
      if (existing.rowCount && existing.rowCount > 0) continue;
      const sqlText = readFileSync(join(drizzleDir, file), 'utf8');
      await pool.query(sqlText);
      await pool.query('INSERT INTO yardpass_schema_migrations (name) VALUES ($1)', [file]);
      console.log(`Applied ${file}`);
    }
  } finally {
    await pool.end();
  }
}

async function main() {
  if (process.argv.includes('--check')) {
    checkMigrations();
    return;
  }
  checkMigrations();
  await applyMigrations();
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
