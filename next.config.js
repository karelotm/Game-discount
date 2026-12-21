/** @type {import('next').NextConfig} */
const nextConfig = {
  // Self-hosted (Coolify): standalone server bundle, run with `node server.js`
  output: 'standalone',
  images: {
    // Steam/CheapShark CDN images are already sized; skip the sharp optimizer
    // (CPU) on the shared server.
    unoptimized: true,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'cdn.akamai.steamstatic.com',
      },
      {
        protocol: 'https',
        hostname: 'shared.akamai.steamstatic.com',
      },
      {
        protocol: 'https',
        hostname: 'store.akamai.steamstatic.com',
      },
      {
        protocol: 'https',
        hostname: 'steamcdn-a.akamaihd.net',
      },
      {
        protocol: 'https',
        hostname: 'www.cheapshark.com',
      },
    ],
  },
};

module.exports = nextConfig;
