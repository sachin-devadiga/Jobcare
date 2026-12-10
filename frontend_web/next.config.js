/**
 * Next.js config for Cloudflare Pages deployment via Wrangler.
 *
 * The app is a pure client-side dashboard — all data comes from the Django
 * API through axios using NEXT_PUBLIC_API_URL. There are no API routes and no
 * server-side data needs, so a static export is deployed to Cloudflare's CDN
 * with `wrangler pages deploy out`.
 */
const nextConfig = {
  reactStrictMode: true,
  swcMinify: true,
  // Static export to `out/` — served by Cloudflare Pages (no Node server).
  output: 'export',
  images: {
    unoptimized: true,
    domains: ['localhost', 'api.jobcare.voice', 'jobcare.voice'],
  },
  trailingSlash: true,
  // next-pwa is not used on Cloudflare: Cloudflare caches static assets at
  // the edge and a service worker would serve stale auth UI.
};

module.exports = nextConfig;
