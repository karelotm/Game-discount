import { NextRequest, NextResponse } from 'next/server';
import { runDdl } from '@/lib/db/ddl';

export const dynamic = 'force-dynamic';

/**
 * GET /api/db-migrate
 * Creates all tables. Protected by CRON_SECRET.
 * Call once after setting up the database.
 */
export async function GET(req: NextRequest) {
  const authHeader = req.headers.get('authorization');
  if (!process.env.CRON_SECRET || authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const url = process.env.POSTGRES_URL;
  if (!url) {
    return NextResponse.json({ error: 'POSTGRES_URL not set' }, { status: 500 });
  }

  try {
    await runDdl(url);
    return NextResponse.json({ ok: true, message: 'All tables created' });
  } catch (err) {
    console.error('Migration error:', err);
    return NextResponse.json({ error: 'Migration failed' }, { status: 500 });
  }
}
