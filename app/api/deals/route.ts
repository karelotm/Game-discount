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

  const params = new URLSearchParams({
    storeID: searchParams.get('storeID') || '1',
    pageSize: searchParams.get('pageSize') || '20',
    sortBy: searchParams.get('sortBy') || 'Deal Rating',
    onSale: '1',
  });

  const optional = ['upperPrice', 'lowerPrice', 'metacritic', 'pageNumber', 'steamRating', 'title'];
  for (const key of optional) {
    const val = searchParams.get(key);
    if (val) params.set(key, val);
  }

  try {
    const res = await fetch(`https://www.cheapshark.com/api/1.0/deals?${params}`, { headers, ...UPSTREAM_FETCH });
    if (!res.ok) {
      return NextResponse.json({ error: `CheapShark returned ${res.status}` }, { status: 502 });
    }
    const data = await res.json();
    return NextResponse.json(data, { headers: PUBLIC_CACHE_HEADERS });
  } catch (err) {
    console.error('Deals fetch error:', err);
    return NextResponse.json({ error: 'Failed to fetch deals' }, { status: 500 });
  }
}
