# syntax=docker/dockerfile:1
# Self-hosted image for Coolify (node:24-slim / glibc, Next.js standalone).
# Build in CI only (never on the production server).

FROM node:24-slim AS base
ENV NEXT_TELEMETRY_DISABLED=1

# ---- deps ----
FROM base AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

# ---- build ----
FROM base AS builder
WORKDIR /app
# NEXT_PUBLIC_* values are inlined at build time (GitHub repo `vars`).
# Empty values fall back to the defaults in code.
ARG NEXT_PUBLIC_SITE_URL=""
ARG NEXT_PUBLIC_ADSENSE_PUB_ID=""
ARG NEXT_PUBLIC_AD_SLOT_BANNER_TOP=""
ARG NEXT_PUBLIC_AD_SLOT_SIDEBAR=""
ARG NEXT_PUBLIC_AD_SLOT_IN_FEED=""
ARG NEXT_PUBLIC_AD_SLOT_BANNER_BOTTOM=""
ENV NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL \
    NEXT_PUBLIC_ADSENSE_PUB_ID=$NEXT_PUBLIC_ADSENSE_PUB_ID \
    NEXT_PUBLIC_AD_SLOT_BANNER_TOP=$NEXT_PUBLIC_AD_SLOT_BANNER_TOP \
    NEXT_PUBLIC_AD_SLOT_SIDEBAR=$NEXT_PUBLIC_AD_SLOT_SIDEBAR \
    NEXT_PUBLIC_AD_SLOT_IN_FEED=$NEXT_PUBLIC_AD_SLOT_IN_FEED \
    NEXT_PUBLIC_AD_SLOT_BANNER_BOTTOM=$NEXT_PUBLIC_AD_SLOT_BANNER_BOTTOM
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# ---- runtime ----
FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production \
    HOSTNAME=0.0.0.0 \
    PORT=3000 \
    NODE_OPTIONS=--max-old-space-size=256

RUN groupadd --system --gid 1001 nodejs \
 && useradd --system --uid 1001 --gid nodejs nextjs

COPY --from=builder --chown=nextjs:nodejs /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
# Data cache for the upstream proxy routes (fetch revalidate) lives here.
RUN mkdir -p .next/cache && chown -R nextjs:nodejs .next

# Container-level healthcheck (Coolify can also probe /api/health itself). No curl in slim.
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

USER nextjs
EXPOSE 3000
CMD ["node", "server.js"]
