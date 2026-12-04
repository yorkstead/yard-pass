import { defineConfig } from 'drizzle-kit';

// Neon best practice: schema migrations use the direct (non-pooled) connection string
const migrationUrl = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;

export default defineConfig({
  schema: './src/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: {
    url: migrationUrl || '',
  },
  verbose: true,
});
