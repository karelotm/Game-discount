import { NextRequest, NextResponse, connection } from 'next/server';
import { UPSTREAM_FETCH, PUBLIC_CACHE_HEADERS } from '@/lib/upstream-cache';

// Not `dynamic = 'force-dynamic'`: that forces fetchCache 'force-no-store' and
// would disable the per-fetch revalidate below. `await connection()` keeps the
// handler request-time while upstream fetches are cached for 5 minutes.

const headers = {
  'User-Agent': 'SteamDealsHub/1.0 (Next.js; Vercel)',
  'Accept': 'application/json',
};

export async function GET(req: NextRequest) {
  await connection();
  const { searchParams } = new URL(req.url);
  const appids = searchParams.get('appids');

  if (!appids) {
    return NextResponse.json({ error: 'Missing appids parameter' }, { status: 400 });
  }

  const cc = searchParams.get('cc') || process.env.STEAM_COUNTRY_CODE || 'us';

  try {
    const res = await fetch(
      `https://store.steampowered.com/api/appdetails/?appids=${appids}&cc=${cc}`,
      { headers, ...UPSTREAM_FETCH }
    );
    if (!res.ok) {
      return NextResponse.json({ error: `Steam returned ${res.status}` }, { status: 502 });
    }
    const data = await res.json();
    return NextResponse.json(data, { headers: PUBLIC_CACHE_HEADERS });
  } catch (err) {
    console.error('Game detail fetch error:', err);
    return NextResponse.json({ error: 'Failed to fetch game details' }, { status: 500 });
  }
}
