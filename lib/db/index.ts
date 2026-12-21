import { Pool } from 'pg';
import { drizzle as drizzlePg, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { neon } from '@neondatabase/serverless';
import { drizzle as drizzleNeon } from 'drizzle-orm/neon-http';
import * as schema from './schema';
import { isNeonUrl } from './url';

type Db = NodePgDatabase<typeof schema>;

let _pool: Pool | null = null;

/**
 * Shared node-postgres pool (self-hosted Postgres). Created lazily so builds
 * and imports never need POSTGRES_URL.
 */
export function getPool(): Pool {
  if (!_pool) {
    const url = process.env.POSTGRES_URL;
    if (!url) {
      throw new Error('POSTGRES_URL environment variable is not set');
    }
    _pool = new Pool({ connectionString: url, max: 5, idleTimeoutMillis: 30_000 });
    _pool.on('error', (err) => {
      console.error('Postgres pool error:', err);
    });
  }
  return _pool;
}

function getDb(): Db {
  const url = process.env.POSTGRES_URL;
  if (!url) {
    throw new Error('POSTGRES_URL environment variable is not set');
  }
  // Keep the Neon HTTP driver only for *.neon.tech hosts (Vercel/Neon era);
  // everything else (Coolify shared Postgres) uses node-postgres.
  if (isNeonUrl(url)) {
    // Same query-builder API; only the driver differs.
    return drizzleNeon(neon(url), { schema }) as unknown as Db;
  }
  return drizzlePg(getPool(), { schema });
}

// Lazy singleton — only created when first used
let _db: Db | null = null;

export function db() {
  if (!_db) _db = getDb();
  return _db;
}

export * from './schema';
