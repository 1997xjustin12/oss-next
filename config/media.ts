/**
 * Hosts a page image may come from: the CDNs in next.config.ts `remotePatterns`
 * that admin settings link to. Media (Admin → Media) serves its files from
 * bbq-spaces. A picker offered with this list only lets the admin pick files
 * the pages can show.
 */
export const SITE_IMAGE_HOSTS: readonly string[] = [
  'bbq-spaces.sfo3.cdn.digitaloceanspaces.com',
  'onsite-cdn.sfo3.cdn.digitaloceanspaces.com',
]
