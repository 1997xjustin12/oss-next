import { FOR_SALE_FAQS } from './forSaleContent'
import type { LocationImage, LocationTemplate } from '@/types/locationPage'

/**
 * The location pages' template, seeded from WordPress's Atlanta and Calgary
 * pages (one Elementor template). Every location renders this; a location's
 * record (lib/data/locationPages.ts) adds its own place, cities, map, stories
 * and photos, and may replace any wording here.
 *
 * Placeholders are filled per page: {city}, {region}, {regionName},
 * {cityRegion}, {phone}, and {lowestRent} (the depot's cheapest rental, live).
 * [[…]] is the red accent; [label](/path) a link.
 *
 * Copy corrections (owner approved for migrated pages): phones are the sales
 * line, "glad you dia" is "did", "explore all you" is "your". The rental's
 * "as low as $99 a month" is the depot's lowest rent from the catalogue
 * ({lowestRent}), as the owner asked (2026-11-09).
 */

/** The backend's copy of the WordPress media, where most of these pages' images live. */
export const LOCATION_MEDIA = 'https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana'

/** A delivery photo. Its caption (container, date, place) is part of the image; the alt names the place. */
export function locationDeliveryPhoto(file: string, city: string): LocationImage {
  // A full link (a Media file), or a file name on the backend's old media.
  return { src: file.startsWith('https://') ? file : `${LOCATION_MEDIA}/${file}`, alt: `Shipping container delivered in ${city}`, width: 365, height: 362 }
}

/** WordPress's carousel after Atlanta's own three, in its order: [file, place]. */
const DELIVERED: readonly (readonly [string, string])[] = [
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-long-beach-2-671b560406448webpbv-nxjyyy3-5f5349783959.webp', 'Long Beach'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-dallas-2-671b560428232webpbv-dfgs8cr-0287d4979b6a.webp', 'Dallas'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-portland-2-671b5605eb263webpbv-aqwh0hw-bd2c701e4dc0.webp', 'Portland'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-oakland-3-671b5607c2080webpbv-aca78cf3824e.webp', 'Oakland'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-cleveland-2-671b5605cf6f1webpbv-3557abc92779.webp', 'Cleveland'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-louisville-671b5609684edwebpbv-bc24003d08d7.webp', 'Louisville'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-cincinnati-671b5607e2059webpbv-b73ed31a8405.webp', 'Cincinnati'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-chicago-7-671b56097425dwebpbv-2c1297c5f1b9.webp', 'Chicago'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-charlotte-671b560b419c4webpbv-cd110bc7511d.webp', 'Charlotte'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-austin-2-671b560b2a209webpbv-3630c47a879d.webp', 'Austin'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-seattle-4-671b560cdf2edwebpbv-fff5f403cb5b.webp', 'Seattle'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-omaha-3-671b560cc51edwebpbv-73eb25dca28f.webp', 'Omaha'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-new-orleans-3-671b560e9ce8fwebpbv-87826a41503a.webp', 'New Orleans'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-denver-4-671b560e79dcewebpbv-0ebc283fd980.webp', 'Denver'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-miami-3-671b5611d0a89webpbv-a4f6ca7a9ad2.webp', 'Miami'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-detroit-3-671b5610638f3webpbv-a16ec595b0a6.webp', 'Detroit'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-baltimore-6-671b56100f99cwebpbv-c2c6d483cf16.webp', 'Baltimore'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-norfolk-2-671b561215a50webpbv-814adcb78b24.webp', 'Norfolk'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-memphis-2-671b5613aa050webpbv-4de682a8443c.webp', 'Memphis'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-kansas-2-671b56133dac2webpbv-16ada105e528.webp', 'Kansas City'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-houston-5-671b5614ef8bdwebpbv-4ceb5f827589.webp', 'Houston'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-dallas-671b5615330a1webpbv-2804ac07f7c7.webp', 'Dallas'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-savannah-3-671b56169f6c2webpbv-1e9a47de4540.webp', 'Savannah'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-canada-671b5616cc96ewebpbv-6749a8715451.webp', 'Canada'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-salt-lake-city-2-671b56185fa0dwebpbv-60c82f7af027.webp', 'Salt Lake City'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-indianapolis-3-671b5618706bawebpbv-a3ebb7b88920.webp', 'Indianapolis'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-tampa-671b561b844e9webpbv-afba2be71868.webp', 'Tampa'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-new-orleans-2-671b561a12720webpbv-3622ffac0397.webp', 'New Orleans'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-detroit-2-671b561b8b558webpbv-7680f2a338ea.webp', 'Detroit'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-denver-3-671b5619e5e40webpbv-f94bfbb3abec.webp', 'Denver'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-st-louis-671b561d1ab19webpbv-1e0dcf3c6ecd.webp', 'St. Louis'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-oakland-2-671b561cdd878webpbv-4f3f2f58392e.webp', 'Oakland'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-seattle-3-671b561e7c32ewebpbv-7e72219a4a7e.webp', 'Seattle'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-atlanta-7-671b561eb215fwebpbv-a0bb24d779cb.webp', 'Atlanta'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-nashville-3-671b5620508eawebpbv-84bc6959e6eb.webp', 'Nashville'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-detroit-671b562041b40webpbv-f5d6573ebc4f.webp', 'Detroit'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-charleston-671b5621c219fwebpbv-e69b0a598918.webp', 'Charleston'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-toronto-2-671b562369c93webpbv-121219294516.webp', 'Toronto'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-minneapolis-671b5621c70a3webpbv-56941be9324d.webp', 'Minneapolis'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-indianapolis-2-671b56233906cwebpbv-9b4df2ee3aaf.webp', 'Indianapolis'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-tacoma-3-671b56252e21bwebpbv-f891bbf14454.webp', 'Tacoma'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-san-antonio-2-671b5624c30dawebpbv-7976f9fa05a8.webp', 'San Antonio'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-winnipeg-2-671b562668b3ewebpbv-8574ed0c3f14.webp', 'Winnipeg'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-atlanta-6-671b5626c5011webpbv-e099c4119ff9.webp', 'Atlanta'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-winniped-671b562987af7webpbv-52d8a0d10638.webp', 'Winnipeg'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-norfolk-671b562879c49webpbv-0bc2b7f7e574.webp', 'Norfolk'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-atlanta-4-671b5628182d9webpbv-a63b28ab00d7.webp', 'Atlanta'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-los-angeles-2-671b562b28f91webpbv-e0a5367c3cec.webp', 'Los Angeles'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-laredo-671b562a324ffwebpbv-b7a408ac539d.webp', 'Laredo'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-vancouver-671b562d7ecacwebpbv-e5e42c7743be.webp', 'Vancouver'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-houston-4-671b562bd471ewebpbv-87f107045031.webp', 'Houston'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-calgary-671b562cdbc17webpbv-d7900e620828.webp', 'Calgary'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-omaha-2-671b562f57ecdwebpbv-99c3c71d5af9.webp', 'Omaha'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-el-paso-671b562e88a52webpbv-17d9296e564f.webp', 'El Paso'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-jacksonville-3-671b563056e88webpbv-05870a835d67.webp', 'Jacksonville'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-houston-3-671b56312d4a0webpbv-251abba59d7f.webp', 'Houston'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-atlanta-3-671b5631c366ewebpbv-1a7a01233bc1.webp', 'Atlanta'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-los-angeles-671b5632b4490webpbv-1b2c994fe1b3.webp', 'Los Angeles'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-baltimore-5-671b563341d37webpbv-abd7e9f08592.webp', 'Baltimore'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-seattle-2-671b5634764c6webpbv-9f822de1323d.webp', 'Seattle'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-baltimore-4-671b563504d28webpbv-1128b3d01caf.webp', 'Baltimore'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-oakland-671b56362e4f7webpbv-a9388c2372d7.webp', 'Oakland'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-baltimore-3-671b5636936bdwebpbv-dccd72946daf.webp', 'Baltimore'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-tacoma-2-671b56382b480webpbv-f6e9ce263793.webp', 'Tacoma'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-memphis-671b5639b43edwebpbv-319190a5ac19.webp', 'Memphis'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-chicago-6-671b56395b283webpbv-ff1a960f7fb1.webp', 'Chicago'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-boston-671b5637ebf67webpbv-0af785561bdc.webp', 'Boston'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-miami-2-671b563b7f17awebpbv-33f4606b92a0.webp', 'Miami'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-jacksonville-2-671b563b2baf7webpbv-0fd24cd2f641.webp', 'Jacksonville'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-nashville-2-671b563cba36ewebpbv-6d843a9f19ab.webp', 'Nashville'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-austin-671b563d31812webpbv-fbdccf79a5f4.webp', 'Austin'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-cleveland-671b563eddf0dwebpbv-86fbfad9311b.webp', 'Cleveland'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-atlanta-2-671b563e799f4webpbv-76e3ee343128.webp', 'Atlanta'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-houston-2-671b5640255e5webpbv-1879a2e03b99.webp', 'Houston'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-chicago-5-671b56406c78awebpbv-2389f69ab4e5.webp', 'Chicago'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-indianapolis-671b564396fefwebpbv-54148f39b7f4.webp', 'Indianapolis'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-denver-2-671b564274160webpbv-4a068fdf9174.webp', 'Denver'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-chicago-4-671b5641e1267webpbv-93e5287f9b11.webp', 'Chicago'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-nashville-671b56455a571webpbv-764ed5cdb57e.webp', 'Nashville'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-kansas-671b56443e352webpbv-8e08282d6a52.webp', 'Kansas City'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-long-beach-671b5645e586ewebpbv-c533aabf740a.webp', 'Long Beach'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-chicago-3-671b5646e84edwebpbv-95220a69e46d.webp', 'Chicago'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-baltimore-2-671b5647ba5a4webpbv-bbbc5e47da1f.webp', 'Baltimore'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-salt-lake-city-671b56499dd6ewebpbv-ee032346068b.webp', 'Salt Lake City'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-new-orleans-671b5648ad9fbwebpbv-d584f44db0b1.webp', 'New Orleans'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-baltimore-671b564a60f41webpbv-553729ce727e.webp', 'Baltimore'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-atlanta-671b564b41147webpbv-4a9d390d7f0b.webp', 'Atlanta'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-jacksonville-671b564d05b6fwebpbv-6488fd06954a.webp', 'Jacksonville'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-chicago-2-671b564c267aawebpbv-b6c12c2995bc.webp', 'Chicago'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-portland-671b564f70c28webpbv-02555b9c5ba4.webp', 'Portland'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-houston-671b564dd213ewebpbv-36df01429da5.webp', 'Houston'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-denver-671b564e8276dwebpbv-49aa08514003.webp', 'Denver'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-san-antonio-671b565146cf2webpbv-c87d61a5d0b3.webp', 'San Antonio'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-chicago-671b56505e7d8webpbv-9d07d031a646.webp', 'Chicago'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-toronto-671b565305e59webpbv-55ac1a2bb87c.webp', 'Toronto'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-montreal-671b5652015c7webpbv-140bd2064899.webp', 'Montreal'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-tacoma-671b56548fe9bwebpbv-e63ed8e98863.webp', 'Tacoma'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-savannah-2-671b5653c3102webpbv-f1854ac295b5.webp', 'Savannah'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-omaha-671b56555e62cwebpbv-a075d8d93421.webp', 'Omaha'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-seattle-671b56563dadcwebpbv-032995bbf4cf.webp', 'Seattle'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-miami-671b5656c4472webpbv-6a9ad7fbb8ac.webp', 'Miami'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-savannah-671b56588df0fwebpbv-c03025540363.webp', 'Savannah'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-mobile-671b5657cc3cdwebpbv-c5277e17a2ad.webp', 'Mobile'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-mobile-2-671b56599e90awebpbv-c9d3cdc1684e.webp', 'Mobile'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-tampa-2-671b565b6e131webpbv-bd6636d743bc.webp', 'Tampa'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-savannah-4-671b565a3fa49webpbv-9c50408f7e23.webp', 'Savannah'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-jacksonville-4-671b565d6767ewebpbv-bc10c6e3ff99.webp', 'Jacksonville'],
  ['https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-cleveland-3-671b565beb347webpbv-fc4b8fdf9d54.webp', 'Cleveland'],
]

export const LOCATION_TEMPLATE_DEFAULT: LocationTemplate = {
  sections: [
    { id: 'hero', enabled: true },
    { id: 'budgetBand', enabled: true },
    { id: 'options', enabled: true },
    { id: 'products', enabled: true },
    { id: 'buy', enabled: true },
    { id: 'delivered', enabled: true },
    { id: 'satisfaction', enabled: true },
    { id: 'callBand', enabled: true },
    { id: 'featured', enabled: true },
    { id: 'news', enabled: true },
    { id: 'video', enabled: true },
    { id: 'overview', enabled: true },
    { id: 'purchase', enabled: true },
    { id: 'rental', enabled: true },
    { id: 'rto', enabled: true },
    { id: 'closingBand', enabled: true },
    { id: 'resources', enabled: false },
    { id: 'pricingForm', enabled: false },
    { id: 'newsletter', enabled: false },
    { id: 'faq', enabled: false },
  ],
  text: {
    hero: {
      heading: 'Shipping Containers For Sale [[{cityRegion}]]',
      tagline: '100% Satisfaction Guaranteed - Highest Customer Satisfaction -Founded in 2002',
    },
    budgetBand: 'WE HAVE CONTAINERS FOR EVERY BUDGET!',
    options: { heading: 'Select An Option Below', cta: 'See Prices' },
    products: {
      heading: 'Explore our top-selling shipping containers available in [[{cityRegion}]]',
      intro:
        'Get competitive prices and fast delivery across the {cityRegion} area. Click on each product to learn more and secure the best deal on quality storage containers today.',
      cta: 'Shop All Products - {cityRegion}',
    },
    buy: {
      // 51 of the 52 WordPress location pages name the city here; Atlanta, the
      // one that names the state, keeps it through its own override.
      heading: 'Buy A Shipping Container In [[{cityRegion}]] At the best price',
      body: 'Looking to buy a shipping container in {regionName} at an unbeatable price? [On-Site Storage Solutions](/) has got you covered. We offer containers in sizes from 10ft to 40ft, including high cube containers. You can choose from new, used, or refurbished options. Discover unbeatable value and fast delivery for all your container needs. Contact us today to learn more about our special offers!',
      cta: 'See All Container Prices',
      citiesHeading: '',
    },
    delivered: { heading: 'Shipping Containers Delivered' },
    satisfaction: {
      heading: '100% Satisfaction Guaranteed',
      body: 'Our satisfaction guarantee makes buying or renting a container easy and worry-free. Call to order from our friendly experienced sales associates or just order online using our website. Our website is a great place to start learning more about container prices, types, conditions, and grades. Order today you will be glad you did.',
      cta: 'Check out our reviews',
    },
    callBand: 'Ready to Buy a shipping container? [[Call {phone} for more savings!]]',
    stories: { featuredLabel: 'FEATURED', newsLabel: 'NEWS & UPDATES', readMore: 'Read More', readLess: 'Read Less' },
    video: { title: 'Find Shipping Containers Near You with On-Site Storage Solutions!' },
    overview: {
      heading: 'Portable Storage Containers [[For Sale, Rent & Rent-To-Own in {city}]]',
      body: 'On-Site Storage Solutions offers top-quality portable storage containers in [[{cityRegion}]], perfect for residential, commercial, or industrial use. Choose from new and used steel containers to suit your needs at unbeatable prices. Safely store inventory, construction materials, or furniture during a remodel with peace of mind. Call us at {phone} to get started today!',
    },
    purchase: {
      heading: 'Purchase Your Storage Containers',
      body: 'On-Site Storage Solutions offers top-quality portable storage containers or conex boxes in [[{city}, {regionName}]], perfect for residential storage space, commercial, or businesses seeking industrial use. Choose from new and used steel containers to suit your needs at unbeatable prices. Safely store inventory, construction materials, or furniture during a remodel with peace of mind. Call us at {phone} to get started today!',
      cta: 'Buy A Container',
    },
    rental: {
      heading: 'Shipping Container Rental',
      body: 'Looking for flexible storage solutions? On-Site Storage Solutions offers shipping container rental in [[{city}]] at the lowest rates, starting as low as {lowestRent} a month. Some areas may require sales tax. Give us a call at {phone} during business days to discuss your temporary or long-term rental needs, and we’ll guide you through the container rental process.',
      cta: 'Rent A Container',
    },
    rto: {
      heading: 'Shipping Container Rent-To-Own',
      body: 'In addition, we proudly present a Rent-To-Own Option in partnership with My Container Rental offering plans in {city} for as low as $61.36 per month, providing payment plans that suit your needs, including 6, 12, 18, and 24-month terms, as well as long-term programs. For more information, call us at {phone} to explore all your shipping container options in {cityRegion}.',
      cta: 'Rent-to-own A Container',
    },
    closingBand: 'Ready to purchase? Call now for more [[discounts!]]',
    resources: { heading: '[[{city}]] Container Resources' },
    pricingForm: { heading: 'Get the [[Best]] Pricing Now!' },
    newsletter: {
      heading: 'Get the Best Deals on Containers – [[Before Anyone Else!]]',
      body: 'Sign up to get insider access to special offers, new container arrivals, and expert tips on container storage and modifications.',
      note: 'We’ll never spam you. Just helpful info and great deals.',
    },
    faq: { heading: 'Frequently Asked [[Questions]]' },
  },
  media: {
    heroBackground: `https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-new-homepage-banner-4a38d351a834.webp`,
    satisfactionSeal: { src: `https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-satisfaction-guaranteed-1-feb894c96222.webp`, alt: '', width: 149, height: 141 },
    purchaseImage: {
      src: `https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-how-to-buy-a-shipping-container-66e2b7f9b0-e9a6970e0689.webp`,
      alt: 'On-Site Storage team member in a hard hat and safety vest',
      width: 577,
      height: 388,
    },
    rentalImage: { src: `https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-shipping-container-rental-66e2baa616062-7339e7050ebf.webp`, alt: 'shipping container for rent', width: 541, height: 362 },
    rtoImage: { src: `https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-shipping-container-rent-to-own-66e2bc2d01f-5f9e4ee292d0.webp`, alt: 'shipping container rent to own', width: 557, height: 365 },
    youtubeId: 'FHhyeGprAvQ',
  },
  options: {
    buy: {
      image: { src: `https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-buy-container-image-67da335807fc5webpbv-nb-72ded139c394.webp`, alt: 'Buy a shipping container', width: 330, height: 171 },
      bullets: ['Guaranteed Lowest Price', 'Huge Selection', 'Location Near You'],
      ptype: 'buy',
    },
    rent: {
      image: { src: `https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-rent-logo-imagewebpbv-1311c4284206.webp`, alt: 'Rent a shipping container', width: 1224, height: 637 },
      bullets: ['Lowest Price Rate', 'Free Rent', 'Fast Delivery'],
      ptype: 'rental',
    },
    rto: {
      image: { src: `https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-location-rent-to-own-containers-croppedwebpbv-bw30i-9f3cffc6f083.webp`, alt: 'Rent-to-own a shipping container', width: 342, height: 180 },
      bullets: ['Affordable Monthly Payment', 'Huge Selection', 'Everyone Qualifies'],
      ptype: 'rto',
    },
  },
  productSpecs: ['used_20s_asis', 'used_20s_wwt', 'used_20s_cw', 'used_40s_asis'],
  deliveredPhotos: DELIVERED.map(([file, city]) => locationDeliveryPhoto(file, city)),
  // The five the Los Angeles page shows: the for-sale page's, less "What is a conex box?".
  faqs: FOR_SALE_FAQS.filter((faq) => faq.question !== 'What is a conex box?'),
}
