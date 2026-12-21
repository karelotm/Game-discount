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
  const query = searchParams.get('q');

  if (!query) {
    return NextResponse.json({ error: 'Missing search query' }, { status: 400 });
  }

  try {
    const res = await fetch(
      `https://www.cheapshark.com/api/1.0/games?title=${encodeURIComponent(query)}&limit=20`,
      { headers, ...UPSTREAM_FETCH }
    );
    if (!res.ok) {
      return NextResponse.json({ error: `CheapShark returned ${res.status}` }, { status: 502 });
    }
    const data = await res.json();
    return NextResponse.json(data, { headers: PUBLIC_CACHE_HEADERS });
  } catch (err) {
    console.error('Search fetch error:', err);
    return NextResponse.json({ error: 'Failed to search' }, { status: 500 });
  }
}
