import type { NextConfig } from "next";
import { WP_REDIRECTS } from "./config/wpHiddenPages";
import { withTrailingSlash } from "./lib/trailingSlash";

const nextConfig: NextConfig = {
  cacheComponents: true,

  // Public pages end in `/` (lib/trailingSlash.ts). `trailingSlash` makes the
  // URLs Next generates (canonicals) carry the slash; `skipTrailingSlashRedirect`
  // stops Next redirecting every path itself, which would also move the API
  // (health checks, webhooks) and the admin. proxy.ts redirects public pages
  // only. Both forms of a path render the same page.
  trailingSlash: true,
  skipTrailingSlashRedirect: true,

  // The Docker image (Dockerfile) sets NEXT_OUTPUT=standalone so the build
  // emits a self-contained server.js. Vercel and local dev leave it unset.
  ...(process.env.NEXT_OUTPUT === "standalone" ? { output: "standalone" as const } : {}),

  images: {
    // Optimized copies are kept for 31 days instead of the 4-hour default, so
    // each image is transformed (and billed) far less often. There is no purge:
    // a remote file replaced under the same URL keeps its old optimized copy
    // until this expires, so give a replaced file a new name.
    minimumCacheTTL: 2678400,
    // AVIF first (roughly 20–30% smaller than WebP at the same quality), WebP
    // for browsers without it. Chosen per request from the Accept header. AVIF
    // is slower to encode, but each size is encoded once and then cached for
    // the TTL above. Applies site-wide.
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [
      { protocol: 'https', hostname: 'onsite-cdn.sfo3.cdn.digitaloceanspaces.com' },
      { protocol: 'https', hostname: 'bbq-spaces.sfo3.cdn.digitaloceanspaces.com' },
      { protocol: 'https', hostname: 'lh3.googleusercontent.com' },
      // YouTube poster frames for the PDP video facades (lib/productVideos.ts)
      { protocol: 'https', hostname: 'i.ytimg.com' },
      { protocol: 'https', hostname: 'secure.gravatar.com' },
    ],
  },

  /**
   * Long-cache the walkaround videos.
   *
   * Files under `public/` are served with `must-revalidate` by default, so
   * every return to a product page costs at least a round trip on a ~5MB file
   * — and switching container variant back and forth costs one each way. These
   * are immutable in practice: a new cut is a new upload, and the filename is
   * derived from the specs, so the only way content changes under a name is
   * someone deliberately replacing it. Ten minutes of `stale-while-revalidate`
   * covers that without making a visitor wait for it.
   */
  async headers() {
    return [
      /**
       * Baseline hardening, on every response.
       *
       * - frame-ancestors: no other site can frame these pages, so the login
       *   and register forms cannot be overlaid for clickjacking. Our own
       *   domains stay allowed. This CSP sets nothing else — a script-src
       *   policy would need every third-party script (GTM, reCAPTCHA,
       *   Braintree, the admin's per-page scripts) audited first.
       * - nosniff: a response is only ever run as the type it was served as.
       * - Referrer-Policy: other sites get our origin, never full URLs, which
       *   can carry a password-reset token.
       */
      {
        source: "/:path*",
        headers: [
          {
            key: "Content-Security-Policy",
            value: "frame-ancestors 'self' https://onsitestorage.com https://*.onsitestorage.com",
          },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
      /**
       * The order-status page. Its URL carries the order's uuid, which is the
       * only thing standing between a stranger and the order, so it is
       * sent nowhere as a referrer — not even to our own pages — and kept out
       * of search indexes even if a link to it leaks somewhere crawlable.
       * Listed after the block above so these values win.
       */
      {
        source: "/order-status/:path*",
        headers: [
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
        ],
      },
      /**
       * Keep staging and preview copies out of search.
       *
       * The Docker server answers staging.onsitestorage.com with the same
       * container as the live site (nginx sends every HTTPS hostname there),
       * and Google Search Console was reading it. Every response on those
       * hostnames says noindex: pages, images and files alike, while the live
       * hostname is untouched (the pattern is matched against the whole Host).
       *
       * Header, not a robots.txt Disallow: Google has to be able to fetch a
       * page to see its noindex and drop it; a Disallow would leave the
       * copies it already has in the index.
       */
      {
        source: "/:path*",
        has: [{ type: "host", value: "(staging\\.onsitestorage\\.com|.+\\.vercel\\.app)" }],
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
      {
        source: "/resources/pdp-videos/:file*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, stale-while-revalidate=600",
          },
        ],
      },
    ];
  },

  // WordPress's sitemaps (Yoast) were an index, /sitemap_index.xml, over
  // per-type files (/page-sitemap.xml, /product-sitemap3.xml, …). Search
  // Console and crawlers still ask for them; this app's one sitemap is
  // /sitemap.xml (app/sitemap.ts). `-sitemap` in the second pattern keeps
  // /sitemap.xml itself out of it.
  async redirects() {
    return [
      { source: "/sitemap_index.xml", destination: "/sitemap.xml", permanent: true },
      { source: "/:file([a-z_-]+-sitemap\\d*\\.xml)", destination: "/sitemap.xml", permanent: true },
      // Renamed pages WordPress redirects (config/wpHiddenPages.ts), straight
      // to the slashed address so there is no second hop. A source matches
      // with or without its trailing slash.
      ...WP_REDIRECTS.map(({ source, destination }) => ({
        source,
        destination: withTrailingSlash(destination),
        permanent: true,
      })),
    ];
  },
};

export default nextConfig;
