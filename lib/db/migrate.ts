/**
 * Run this script to create all tables:
 *   npx tsx lib/db/migrate.ts
 *
 * Or use the API route /api/db-migrate (protected by CRON_SECRET).
 *
 * Raw SQL (see ./ddl.ts) rather than drizzle-kit push. Uses node-postgres
 * for self-hosted Postgres; the Neon HTTP driver only for *.neon.tech hosts.
 */
import { runDdl } from './ddl';

async function migrate() {
  const url = process.env.POSTGRES_URL;
  if (!url) {
    console.error('POSTGRES_URL not set');
    process.exit(1);
  }

  await runDdl(url);

  console.log('All tables created successfully.');
}

migrate().catch((err) => {
  console.error(err);
  process.exit(1);
});
