import { CDN } from './containerLandingContent'
import type { AllCityDepot } from '@/types/allCity'

/**
 * The depots the /all-city/ pages hang off (23), keyed as the seed names them
 * (WordPress's tag, normalised: `city-page-md` and `location-baltimore-md` are
 * both `baltimore-md`, `indianapolis-id` is `indianapolis-in`).
 *
 * WordPress had one Elementor template per depot, all with the same words
 * (lib/data/allCityTemplate.ts). What differed is here: the depot and its
 * banner (the product cards are the template's since 2026-11-18). Read from
 * the live pages on 2026-11-13. The code default, which the admin's All City
 * Pages → Depots edits.
 */

/** A banner: a path under the old CDN, or a full link (a Media file). */
const banner = (path: string, height = 455) => ({ src: path.startsWith('https://') ? path : `${CDN}/${path}`, width: 1024, height })

const DEPOTS: Readonly<Record<string, Omit<AllCityDepot, 'key'>>> = {
  'atlanta-ga': {
    depot: 'Atlanta, GA',
    locationSlug: 'atlanta-ga',
    state: 'GA',
    banner: banner('https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-allcity-atlanta-banner-1-1024x455-1ed7bbec9389.webp'),
    depotCityBanner: banner('https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-allcity-atlanta-banner-1-1024x455-1ed7bbec9389.webp'),
  },
  'baltimore-md': {
    depot: 'Baltimore, MD',
    locationSlug: 'baltimore-md-2',
    state: 'MD',
    banner: banner('https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-allcity-baltimore-banner-1024x455-69fed02550c8.webp'),
  },
  'charleston-sc': {
    depot: 'Charleston, SC',
    locationSlug: 'charleston-sc',
    state: 'SC',
    banner: banner('https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-allcity-charleston-banner-1024x455-259a05d0c287.webp'),
  },
  'charlotte-nc': {
    depot: 'Charlotte, NC',
    locationSlug: 'charlotte-nc',
    state: 'NC',
    banner: banner('https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-allcity-charlotte-banner-1024x455-4b2103a08fdc.webp'),
  },
  'chicago-il': {
    depot: 'Chicago, IL',
    locationSlug: 'chicago-il',
    state: 'IL',
    banner: banner('https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-allcity-chicago-banner-1024x455-2fa12626f7a9.webp'),
  },
  'cincinnati-oh': {
    depot: 'Cincinnati, OH',
    locationSlug: 'cincinnati-oh',
    state: 'OH',
    banner: banner('https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-allcity-cincinnati-banner-1024x455-715861feb1e6.webp'),
  },
  'cleveland-oh': {
    depot: 'Cleveland, OH',
    locationSlug: 'cleveland-oh',
    state: 'OH',
    banner: banner('https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-allcity-cleveland-banner-1024x455-94d47dc31966.webp'),
  },
  'columbus-oh': {
    depot: 'Columbus, OH',
    locationSlug: 'columbus-oh',
    state: 'OH',
    banner: banner('https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-allcity-columbus-ohio-depot-1024x410-5e9a8343cbc7.webp', 410),
  },
  'dallas-tx': {
    depot: 'Dallas, TX',
    locationSlug: 'dallas-tx',
    state: 'TX',
    banner: banner('https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-allcity-dallas-banner-1024x455-c78f0fa25c03.webp'),
  },
  'denver-co': {
    depot: 'Denver, CO',
    locationSlug: 'denver-co',
    state: 'CO',
    banner: banner('https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-allcity-denver-banner-1024x455-99f51d20f4a4.webp'),
  },
  'detroit-mi': {
    depot: 'Detroit, MI',
    locationSlug: 'detroit-mi',
    state: 'MI',
    banner: banner('https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-allcity-detroit-banner-1024x455-c615329c5a5c.webp'),
  },
  'el-paso-tx': {
    depot: 'El Paso, TX',
    locationSlug: 'el-paso-tx',
    state: 'TX',
    banner: banner('https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-allcity-el-paso-banner-1024x455-264da9055d59.webp'),
  },
  'houston-tx': {
    depot: 'Houston, TX',
    locationSlug: 'houston-tx',
    state: 'TX',
    banner: banner('https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-allcity-houston-banner-1024x455-c90a965d7684.webp'),
  },
  'indianapolis-in': {
    depot: 'Indianapolis, IN',
    locationSlug: 'indianapolis-in',
    state: 'IN',
    banner: banner('https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-allcity-indianapolis-banner-1024x455-097a850e1b76.webp'),
  },
  'jacksonville-fl': {
    depot: 'Jacksonville, FL',
    locationSlug: 'jacksonville-fl',
    state: 'FL',
    banner: banner('https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-allcity-jacksonville-banner-1024x455-dd728003c6ab.webp'),
  },
  'kansas-city-ks': {
    depot: 'Kansas City, KS',
    locationSlug: 'kansas-city-ks',
    state: 'KS',
    banner: banner('https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-allcity-kansas-banner-1024x455-27aa7077f802.webp'),
  },
  'laredo-tx': {
    depot: 'Laredo, TX',
    locationSlug: 'laredo-tx',
    state: 'TX',
    banner: banner('https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-allcity-laredo-banner-1024x455-703616bee7be.webp'),
  },
  'miami-fl': {
    depot: 'Miami, FL',
    locationSlug: 'miami-fl',
    state: 'FL',
    banner: banner('https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-allcity-miami-banner-1024x455-828ccbfdb499.webp'),
  },
  // Not one of WordPress's: added 2026-12-03 for the North Dakota pages.
  'minneapolis-mn': {
    depot: 'Minneapolis, MN',
    locationSlug: 'minneapolis-mn',
    state: 'MN',
    banner: banner('https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-allcity-minneapolis-banner-1024x455-9e618b3e2023.webp'),
  },
  'raleigh-nc': {
    depot: 'Raleigh, NC',
    locationSlug: 'raleigh-nc',
    state: 'NC',
    banner: banner('https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-allcity-raleigh-banner-1024x455-3d1bbe38ff4d.webp'),
  },
  'san-antonio-tx': {
    depot: 'San Antonio, TX',
    locationSlug: 'san-antonio-tx',
    state: 'TX',
    banner: banner('https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-allcity-san-antonio-1024x455-5167beba6d79.webp'),
  },
  'tampa-fl': {
    depot: 'Tampa, FL',
    locationSlug: 'tampa-fl',
    state: 'FL',
    banner: banner('https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-allcity-tampa-banner-1024x455-62cd6d564883.webp'),
  },
  'wilmington-nc': {
    depot: 'Wilmington, NC',
    locationSlug: 'wilmington-nc',
    state: 'NC',
    banner: banner('https://bbq-spaces.sfo3.cdn.digitaloceanspaces.com/solana/photos/migrated-allcity-wilmington-banner-1024x455-dc49abc6c4cc.webp'),
  },
}

export const ALL_CITY_DEPOTS: Readonly<Record<string, AllCityDepot>> = Object.fromEntries(
  Object.entries(DEPOTS).map(([key, depot]) => [key, { key, ...depot }]),
)
