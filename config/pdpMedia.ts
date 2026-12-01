/**
 * Admin → Container Media: limits for what a stem's settings may hold.
 * The logic is lib/pdpMedia.ts.
 */

/**
 * Hosts a picked file may be served from.
 *
 * The storefront renders these through next/image, which refuses a host that
 * is not in images.remotePatterns (next.config.ts), so a URL anywhere else would
 * break the product page rather than show. Keep this list a subset of those
 * patterns. The backend's file store serves from the first one today.
 */
export const PDP_MEDIA_HOSTS: readonly string[] = [
  'bbq-spaces.sfo3.cdn.digitaloceanspaces.com',
  'onsite-cdn.sfo3.cdn.digitaloceanspaces.com',
];

/** Most gallery photos one stem may have. */
export const PDP_GALLERY_MAX = 20;

/** Longest video title. */
export const PDP_VIDEO_TITLE_MAX = 200;

/** A duration as the thumbnail badge shows it: `0:42`, `12:05`, `1:02:30`. */
export const PDP_VIDEO_DURATION_PATTERN = /^(?:\d{1,2}:)?\d{1,2}:[0-5]\d$/;
