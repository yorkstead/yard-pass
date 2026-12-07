import 'server-only';

import { runMigrations } from '../lib/db/migrate';

runMigrations()
  .then((ran) => {
    console.log(ran.length ? `Applied migrations:\n${ran.map((m) => `  - ${m}`).join('\n')}` : 'Database is up to date.');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Migration failed:', error);
    process.exit(1);
  });
