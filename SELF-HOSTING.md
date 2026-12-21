# Self-hosting (Coolify) — branch `aws-migration`

Docker image (node:24-slim, Next.js `output: 'standalone'`) built by
`.github/workflows/deploy.yml` and pushed to
`ghcr.io/karelotm/game-discount:<sha>` and `:aws-migration`. The server never builds.

## Runtime environment (set in Coolify; values never committed)

| Key | Notes |
|---|---|
| `POSTGRES_URL` | Internal shared-PG URL (no `sslmode`). node-postgres pool, max 5. A `*.neon.tech` host still uses the Neon HTTP driver. |
| `JWT_SECRET` | Session JWT signing. |
| `CRON_SECRET` | Bearer token for `/api/cron/*` and `/api/db-migrate`. Calls are refused when unset. |
| `RESEND_API_KEY`, `RESEND_FROM_EMAIL` | Transactional email (sending domain must stay verified in Resend). |
| `APP_URL` | Absolute site URL for email links (e.g. `https://steam-deals-hub.coupons`). |
| `STEAM_COUNTRY_CODE` | Optional, default `us`. |
| `NODE_OPTIONS` | `--max-old-space-size=256` (baked into image). Memory limit 384 MB. |

The Neon/Vercel integration keys (`DATABASE_URL*`, `POSTGRES_URL_*`, `POSTGRES_PRISMA_URL`,
`PG*`, `POSTGRES_HOST/USER/PASSWORD/DATABASE`, `NEON_*`, `VITE_NEON_AUTH_URL`) are not read by the code.

## Build args (GitHub repo `vars`, all optional)
`NEXT_PUBLIC_SITE_URL` (default `https://steam-deals-hub.coupons`; CI fails if it is set to a
non-https or localhost value), `NEXT_PUBLIC_ADSENSE_PUB_ID` (default: the site's public AdSense ID),
`NEXT_PUBLIC_AD_SLOT_BANNER_TOP`, `NEXT_PUBLIC_AD_SLOT_SIDEBAR`, `NEXT_PUBLIC_AD_SLOT_IN_FEED`,
`NEXT_PUBLIC_AD_SLOT_BANNER_BOTTOM`.

## Database
- Create DB `game_discount`, then **`CREATE EXTENSION IF NOT EXISTS pgcrypto;`** as a superuser
  (tables use `gen_random_uuid()`), restore the Neon dump with `--no-owner --no-acl`, then `ANALYZE`.
- Fresh DB: `GET /api/db-migrate` with `Authorization: Bearer $CRON_SECRET`, or
  `POSTGRES_URL=... npx tsx lib/db/migrate.ts` (idempotent DDL in `lib/db/ddl.ts`).

## Health check
`GET /api/health` → 200 when `select 1` succeeds, 503 otherwise. Interval 30 s, timeout 5 s, start 30 s.

## Scheduled tasks (Coolify, UTC) — replaces `vercel.json` crons
Create them **disabled**, then enable them and remove the Vercel crons in the same minute
(the digests would otherwise be sent twice).

| Schedule | Route |
|---|---|
| `0 */6 * * *` | `/api/cron/check-alerts` |
| `0 8 * * *` | `/api/cron/free-games` |
| `0 10 * * 1` | `/api/cron/weekly-digest` |

Command (run inside the container; the slim image has no curl):

```sh
node -e "fetch('http://localhost:3000/api/cron/check-alerts',{headers:{authorization:'Bearer '+process.env.CRON_SECRET}}).then(r=>{console.log(r.status);process.exit(r.ok?0:1)})"
```

## Caching
The CheapShark/Steam proxy routes (`deals`, `games`, `search`, `featured`, `free-games`,
`game-detail`, and the Steam lookups in `genres`) cache upstream responses for 300 s in Next's
data cache (`.next/cache`, writable by the runtime user) and send
`Cache-Control: public, max-age=60, s-maxage=300, stale-while-revalidate=600`.
Optional: a Cloudflare Cache Rule for those `/api/*` paths. Never for `/api/auth/*`,
`/api/watchlist`, `/api/alerts`, `/api/email/*` or `/api/cron/*`.

## GitHub secrets used by the workflow (create in repo settings)
`COOLIFY_APP_UUID`, `COOLIFY_TOKEN`. The deploy step is skipped when either is absent.

The image is private on GHCR by default: give Coolify registry credentials (a read:packages token) or make the package public.

CI smoke test: after pushing the image, the workflow starts it against a throwaway `postgres:18` service, runs `/api/db-migrate`, checks `/api/health` and the cron 401, and only then calls Coolify.
