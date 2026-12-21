/**
 * Absolute site URL for server-side use (emails, cron links).
 * APP_URL is read at runtime (Coolify env); NEXT_PUBLIC_SITE_URL is inlined
 * at build time; the canonical domain is the last resort so links in emails
 * are never relative.
 */
export function siteUrl(): string {
  const url = process.env.APP_URL || process.env.NEXT_PUBLIC_SITE_URL || 'https://steam-deals-hub.coupons';
  return url.replace(/\/+$/, '');
}
