/**
 * Caching for the CheapShark / Steam proxy routes (self-hosted: every
 * uncached request costs CPU and an outbound call).
 *
 * - `UPSTREAM_FETCH` goes on the outbound fetch: Next's data cache keeps the
 *   upstream response for 5 minutes (keyed by URL + headers).
 * - `PUBLIC_CACHE_HEADERS` goes on the JSON response so Cloudflare/browsers
 *   may cache it too (non-personalised data only).
 */
export const UPSTREAM_REVALIDATE_SECONDS = 300;

export const UPSTREAM_FETCH = { next: { revalidate: UPSTREAM_REVALIDATE_SECONDS } } as const;

export const PUBLIC_CACHE_HEADERS = {
  'Cache-Control': `public, max-age=60, s-maxage=${UPSTREAM_REVALIDATE_SECONDS}, stale-while-revalidate=600`,
} as const;
