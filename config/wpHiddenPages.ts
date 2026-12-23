/**
 * Pages the backend's page list offers but WordPress keeps out of search,
 * checked against the live site on 2026-10-29 (its sitemap, robots meta and
 * redirects). The backend doesn't say which pages these are: its rows carry
 * only path, lastmod and type. So they are listed here until it does; then
 * this file goes.
 *
 * Both lists are left out of /sitemap.xml (app/sitemap.ts).
 */

/**
 * `noindex, nofollow` on WordPress (Yoast). The catch-all renders them with
 * the same robots (app/(market)/[...slug]/page.tsx).
 */
export const WP_NOINDEX_PATHS: readonly string[] = [
  '/armstrong-storage-units',
  '/auburn-storage-units',
  '/bottineau-storage',
  '/camden-shipping-containers',
  '/decatur-shipping-containers',
  '/duo-con-shipping-containers',
  '/elliot-lake-storages',
  '/flin-flon-storage-units',
  '/jamestown-storage-units',
  '/lakewood-storage-units',
  '/las-cruces-shipping-containers',
  '/milford-storage-units-2',
  '/minot-afb-rv-storage',
  '/neepawa-storage-units',
  '/pinawa-storage',
  '/port-alberni-storage',
  '/portable-storage-containers-merritt',
  '/saint-george-storage-units',
  '/shipping-container-for-sale-kingston',
  '/shipping-container-nanaimo',
  '/shipping-container-salem',
  '/shipping-container-squamish',
  '/shipping-containers-ardmore-ok',
  '/shipping-containers-for-sale-albuquerque',
  '/shipping-containers-for-sale-lubbock',
  '/shipping-containers-grand-forks',
  '/shipping-containers-london',
  '/shipping-containers-londonderry',
  '/shipping-containers-stillwater-ok',
  '/state-college-storage-units',
  '/steinbach-storage',
  '/storage-carolina-pr',
  '/storage-containers-concord',
  '/storage-containers-delta',
  '/storage-containers-enid-ok',
  '/storage-containers-maple-ridge-bc',
  '/storage-containers-penticton',
  '/storage-containers-sioux-city-ia',
  '/storage-irving-tx',
  '/storage-rugby',
  '/storage-sapulpa-ok',
  '/storage-unit-bloomington-indiana',
  '/storage-units-barre-vt',
  '/storage-units-bartlesville-ok',
  '/storage-units-bedford',
  '/storage-units-bel-air-md',
  '/storage-units-belle-fourche-sd',
  '/storage-units-black-hawk-sd',
  '/storage-units-brattleboro-vt',
  '/storage-units-bridgeport-wv',
  '/storage-units-burlington-ia',
  '/storage-units-cedar-falls-ia',
  '/storage-units-claremont',
  '/storage-units-clovis-nm',
  '/storage-units-cumberland-ri',
  '/storage-units-des-moines',
  '/storage-units-essex-junction-vt',
  '/storage-units-fishers-indiana',
  '/storage-units-gallup-nm',
  '/storage-units-hedgesville-wv',
  '/storage-units-in-espanola-nm',
  '/storage-units-in-fall-river',
  '/storage-units-in-gary-indiana',
  '/storage-units-johnstown-pa',
  '/storage-units-kokomo-indiana',
  '/storage-units-lafayette-indiana',
  '/storage-units-lehi-utah',
  '/storage-units-mason-city-iowa',
  '/storage-units-merrimack',
  '/storage-units-milton-vt',
  '/storage-units-mitchell-sd',
  '/storage-units-muscatine',
  '/storage-units-nashua',
  '/storage-units-newport-vt',
  '/storage-units-niagara-falls',
  '/storage-units-north-bismark-nd',
  '/storage-units-parkersburg-wv',
  '/storage-units-portales-nm',
  '/storage-units-provo-utah',
  '/storage-units-rawlins-wy',
  '/storage-units-riverton-utah',
  '/storage-units-sault-ste-marie',
  '/storage-units-sturgis-sd',
  '/storage-units-valparaiso-indiana',
  '/storage-units-waterloo',
  '/storage-units-weirton-wv',
  '/storage-units-west-lafayette',
  '/storage-units-woonsocket-ri',
  '/storage-units-worland-wy',
  '/storage-windham',
  '/storageunits-carmel-indiana',
  '/storageunits-fort-wayne-indiana',
  '/swan-river-storage-units',
]

/**
 * `noindex, follow`: pages WordPress's robots.txt meant to keep out of search
 * (decided 2026-12-02). Its rules sat under `User-agent: Googlebot-Image`, so
 * they only ever hid images; these pages were indexable all along. They stay
 * reachable for visitors and the ads and Craigslist posts that link to them.
 * Noindex rather than a robots.txt Disallow: Google has to fetch a page to see
 * that it should drop it.
 */
export const WP_ROBOTS_HIDDEN_PATHS: readonly string[] = [
  '/atlanta',
  '/city-page-bowie-md',
  '/city-page-hamilton-oh',
  '/craigslist-atlanta',
  '/craigslist-los-angeles',
  '/dallas',
  '/detroit',
  '/el-paso',
  '/homepage-v2',
  '/houston',
  '/los-angeles',
  '/miami',
  '/oakland',
  '/product-gallery-with-zipcode',
  '/salt-lake',
  '/shipping-container-rental-chicago',
  '/shipping-container-rental-houston',
  '/shipping-container-rental-los-angeles',
  '/shipping-container-shop',
]

/**
 * Old URLs WordPress 301s, redirected the same way here, so links and rankings
 * that point at them keep working after the move. Every destination checked
 * to answer 200 here.
 *
 * Since 2026-12-23 these are the starting list of Admin → Redirects
 * (lib/data/redirectsDefault.ts), served by the proxy. Once a list is
 * published there it replaces this one, so a change after that is made in the
 * admin, not here.
 *
 * The first group are renamed pages the backend still has under the old URL
 * too, so without these the same content was served at both addresses.
 */
export const WP_REDIRECTS: readonly { source: string; destination: string }[] = [
  { source: '/affordable-shipping-containers-for-sale-in-north-alabama', destination: '/north-alabama-containers' },
  { source: '/buying-shipping-containers-for-sale-in-sacramento-ca', destination: '/shipping-containers-for-sale-sacramento-affordable-and-durable' },
  { source: '/everything-about-standard-sizes-for-shipping-containers', destination: '/everything-about-standard-container-size-for-shipping' },
  { source: '/finding-shipping-containers-for-sale-in-jacksonville-fl', destination: '/shipping-containers-for-sale-jacksonville-fl' },
  { source: '/guide-to-buying-shipping-containers-for-sale-oakland', destination: '/shipping-containers-for-sale-oakland' },
  { source: '/low-cost-shipping-containers-affordable-storage-solutions', destination: '/low-cost-shipping-containers' },
  { source: '/premier-company-for-shipping-containers-for-sale-in-miami', destination: '/container-for-sale-in-miami' },
  { source: '/quick-guide-to-finding-shipping-containers-in-atlanta-ga', destination: '/shipping-containers-atlanta-ga-guide' },
  { source: '/rent-to-own-shipping-containers-near-me', destination: '/rent-to-own-shipping-containers-near-me-storage-solutions' },
  { source: '/smart-financing-solutions-to-help-you-purchase-shipping-containers', destination: '/purchase-shipping-containers-financing-without-bank' },
  { source: '/testing', destination: '/' },
  { source: '/types-of-intermodal-transportation', destination: '/different-types-of-intermodal-transportation' },
  { source: '/unveiling-the-shipping-containers-strength', destination: '/shipping-container-strength' },
  { source: '/where-to-buy-container-seamless-solutions', destination: '/where-to-buy-a-container' },
  { source: '/where-to-buy-shipping-containers/indianapolis-id', destination: '/where-to-buy-shipping-containers/indianapolis-in' },
  { source: '/where-to-find-shipping-containers-for-sale-in-winnipeg', destination: '/shipping-containers-for-sale-in-winnipeg' },
  // Now a city page (2026-12-03). Williston, North Dakota; the other Williston pages are other states.
  { source: '/williston-storage-units', destination: '/all-city/storage-units-in-williston-nd' },
  // Old URLs WordPress 301s whose page the backend doesn't have (404 here
  // without these), found through WordPress's sitemaps on 2026-10-29. Its
  // /checkout -> /cart (empty cart) and /onsite-wholesale-inventory -> /my-account
  // (logged out) are temporary and left out.
  { source: '/blog-test', destination: '/shipping-containers-blogs' },
  { source: '/cargo-container-seattle', destination: '/where-to-buy-shipping-containers/seattle-wa' },
  { source: '/cargo-containers-for-sale-louisville-ky', destination: '/where-to-buy-shipping-containers/louisville-ky' },
  { source: '/cargo-containers-for-sale-new-orleans', destination: '/where-to-buy-shipping-containers/new-orleans-la' },
  { source: '/cargo-containers-for-sale-portland-oregon', destination: '/where-to-buy-shipping-containers/portland-or' },
  { source: '/cargo-containers-minneapolis', destination: '/where-to-buy-shipping-containers/minneapolis-mn' },
  { source: '/cargo-containers-mobile-alabama', destination: '/where-to-buy-shipping-containers/mobile-al' },
  { source: '/cargo-containers-norfolk', destination: '/where-to-buy-shipping-containers/norfolk-va' },
  { source: '/cargo-containers-omaha-ne', destination: '/where-to-buy-shipping-containers/omaha-ne' },
  { source: '/cargo-containers-st-louis', destination: '/where-to-buy-shipping-containers/st-louis-mo' },
  { source: '/cargo-containers-worcester-boston', destination: '/where-to-buy-shipping-containers/worcester-boston-ma' },
  { source: '/exploring-40ft-high-cube-container-dimensions', destination: '/40-foot-high-cube-shipping-container-dimensions-guide' },
  { source: '/new-location-atlanta-sample', destination: '/where-to-buy-shipping-containers/atlanta-ga' },
  { source: '/new-location-template', destination: '/where-to-buy-shipping-containers/new-york-ny-newark-nj' },
  { source: '/sea-containers-calgary', destination: '/where-to-buy-shipping-containers/calgary-ab' },
  { source: '/sea-containers-edmonton', destination: '/where-to-buy-shipping-containers/edmonton-ab' },
  { source: '/sea-containers-for-sale-newark-nj', destination: '/where-to-buy-shipping-containers/new-york-ny-newark-nj' },
  // WordPress sends it to the homepage; this app has the accessories page.
  { source: '/shipping-container-accessories', destination: '/shipping-container-accessory-products' },
  { source: '/shipping-container-columbus', destination: '/where-to-buy-shipping-containers/columbus-oh' },
  { source: '/shipping-containers-different-sizes-images/refrigerated-container', destination: '/shipping-container-pictures-by-type/refrigerated-shipping-container' },
  { source: '/shipping-containers-new-york', destination: '/where-to-buy-shipping-containers/new-york-ny-newark-nj' },
  { source: '/shipping-containers-newark', destination: '/where-to-buy-shipping-containers/new-york-ny-newark-nj' },
  { source: '/tacoma-cargo-container', destination: '/where-to-buy-shipping-containers/tacoma-wa' },
  // 404s from Search Console (2026-11-11): WordPress 301s each of these.
  { source: '/buy-shipping-containers', destination: '/buy-shipping-containers-online' },
  { source: '/container-shipping-industry-2025', destination: '/container-shipping-industry-2026' },
  { source: '/shipping-container-rent-to-own', destination: '/shipping-container-rent-to-own-financing' },
  // WordPress sends it to the homepage (the post is gone).
  { source: '/storage-sea-container-requirements-for-residential-property', destination: '/' },
  { source: '/where-is-the-best-place-to-buy-a-shipping-container', destination: '/best-place-to-buy-shipping-container' },
]
