/**
 * Schema DDL (raw SQL, no drizzle-kit). Shared by `lib/db/migrate.ts` (CLI)
 * and `GET /api/db-migrate`. Every statement is idempotent.
 *
 * Requires the `pgcrypto` extension (gen_random_uuid). On the shared
 * self-hosted Postgres, create it as a superuser before restoring/migrating
 * if the app role cannot: `CREATE EXTENSION IF NOT EXISTS pgcrypto;`
 */
import { Client } from 'pg';
import { neon } from '@neondatabase/serverless';
import { isNeonUrl } from './url';

export const DDL_STATEMENTS: string[] = [
  `CREATE EXTENSION IF NOT EXISTS "pgcrypto"`,
  `CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    verified BOOLEAN NOT NULL DEFAULT false,
    verify_token TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS price_alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    game_title TEXT NOT NULL,
    steam_app_id TEXT,
    cheapshark_game_id TEXT,
    target_price DECIMAL(10,2),
    target_pct INTEGER,
    current_price DECIMAL(10,2),
    is_active BOOLEAN NOT NULL DEFAULT true,
    last_checked TIMESTAMP,
    last_notified TIMESTAMP,
    thumb TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS email_subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type TEXT NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS click_tracking (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    deal_id TEXT NOT NULL,
    store_name TEXT NOT NULL,
    user_id UUID,
    ip TEXT,
    user_agent TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS game_genres (
    steam_app_id TEXT PRIMARY KEY,
    genres JSONB NOT NULL,
    cached_at TIMESTAMP NOT NULL DEFAULT now()
  )`,
];

/** Run all DDL statements in order against `url`. */
export async function runDdl(url: string): Promise<void> {
  if (isNeonUrl(url)) {
    const sql = neon(url);
    for (const stmt of DDL_STATEMENTS) {
      await sql.query(stmt);
    }
    return;
  }
  // One short-lived connection, separate from the app pool.
  const client = new Client({ connectionString: url });
  await client.connect();
  try {
    for (const stmt of DDL_STATEMENTS) {
      await client.query(stmt);
    }
  } finally {
    await client.end();
  }
}
