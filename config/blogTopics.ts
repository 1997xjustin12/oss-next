/**
 * The merged blog list's filters (docs/reference/blog-list-merge.md §3.5).
 *
 * Neither source has usable categories: the backend's are empty and
 * WordPress filed every post under "How to..." / "Blog". So a post's topics
 * and city come from words in its title. Matching is on whole words, after
 * lib/blogIndex.ts's normalizeText (lower case, no accents or punctuation,
 * "20ft" → "20 ft"), so list each form a title uses ("rent", "rental",
 * "renting"). A post can have several topics, or none (it still shows under
 * "All"). `scripts/blog-topic-report.mjs` prints what each one catches.
 */

export type BlogTopic = {
  id: string
  label: string
  /** Whole words or phrases; any one in the title puts the post in the topic. */
  keywords: readonly string[]
  /** Phrases that cancel a match (renting is not rent-to-own). */
  unless?: readonly string[]
}

export const BLOG_TOPICS: readonly BlogTopic[] = [
  {
    id: 'buying',
    label: 'Buying & prices',
    keywords: ['buy', 'buying', 'buyer', 'buyers', 'purchase', 'purchasing', 'price', 'prices', 'pricing', 'cost', 'costs', 'for sale', 'cheap', 'affordable', 'budget', 'deal', 'deals', 'worth', 'sell', 'selling', 'discount', 'wholesale', 'profit', 'profits', 'profitable'],
  },
  {
    id: 'renting',
    label: 'Renting',
    keywords: ['rent', 'rental', 'rentals', 'renting', 'lease', 'leasing', 'hire'],
    unless: ['rent to own', 'lease to own'],
  },
  {
    id: 'rent-to-own',
    label: 'Rent-to-own & financing',
    keywords: ['rent to own', 'lease to own', 'rto', 'finance', 'financing', 'financed', 'credit', 'payment', 'payments', 'monthly', 'loan'],
  },
  {
    id: 'types',
    label: 'Types & conditions',
    keywords: ['type', 'types', 'kind', 'kinds', 'conex', 'sea can', 'sea cans', 'sea train', 'cargo', 'used', 'new', 'one trip', 'new vs used', 'condition', 'conditions', 'grade', 'grades', 'certified', 'certification', 'csc', 'wwt', 'iicl', 'cargo worthy', 'as is', 'refurbished', 'open top', 'open side', 'flat rack', 'double door', 'side by side', 'brand', 'brands', 'metal', 'steel', 'portable', 'stackable', 'industrial'],
    unless: ['new york', 'new jersey', 'new orleans', 'new mexico', 'new zealand'],
  },
  {
    id: 'sizes',
    label: 'Sizes & specs',
    keywords: ['size', 'sizes', 'sizing', 'dimension', 'dimensions', 'measurement', 'measurements', 'weight', 'weigh', 'weighs', 'wide', 'width', 'tall', 'height', 'length', 'high cube', 'high ceiling', 'ft', 'foot', 'feet', 'specs', 'specifications', 'parts', 'knuckles', 'fronts', 'liners', 'mounts', 'corner castings', 'floor', 'flooring', 'door', 'doors', 'roof', 'survey', 'fit'],
  },
  {
    id: 'uses',
    label: 'Uses & modifications',
    keywords: ['use', 'uses', 'idea', 'ideas', 'home', 'homes', 'house', 'houses', 'office', 'offices', 'garage', 'workshop', 'shop', 'restaurant', 'restaurants', 'eatery', 'cafe', 'cafes', 'hotel', 'hotels', 'airbnb', 'dorm', 'dorms', 'studio', 'museum', 'laboratories', 'stage', 'stages', 'workshops', 'customization', 'customized', 'add ons', 'bar', 'bars', 'pub', 'pool', 'cabin', 'shed', 'sheds', 'farming', 'urban', 'accessories', 'mods', 'housing', 'apartment', 'apartments', 'architecture', 'food', 'stall', 'stalls', 'kiosk', 'gym', 'sauna', 'brewery', 'resort', 'resorts', 'kitchen', 'kitchens', 'military', 'constructing', 'two story', 'electricity', 'electrical', 'marketing', 'business', 'businesses', 'farm', 'garden', 'modification', 'modifications', 'modified', 'modify', 'convert', 'conversion', 'diy', 'design', 'designs', 'build', 'building', 'project', 'projects'],
  },
  {
    id: 'delivery',
    label: 'Delivery & site prep',
    keywords: ['delivery', 'deliver', 'delivered', 'transport', 'transporting', 'shipping cost', 'permit', 'permits', 'zoning', 'foundation', 'foundations', 'site prep', 'site preparation', 'job site', 'ground', 'bury', 'placement', 'move', 'moving', 'access', 'relocation', 'ship your own'],
  },
  {
    id: 'reefer',
    label: 'Reefer & cold storage',
    keywords: ['reefer', 'reefers', 'refrigerated', 'refrigeration', 'cold storage', 'freezer', 'temperature'],
  },
  {
    id: 'storage',
    label: 'Storage',
    keywords: ['storage', 'self storage', 'storage unit', 'storage units', 'storing', 'organize', 'organization', 'declutter'],
  },
  {
    id: 'care',
    label: 'Care, safety & security',
    keywords: ['rust', 'paint', 'painting', 'maintenance', 'maintain', 'repair', 'repairs', 'insulation', 'insulate', 'ventilation', 'condensation', 'moisture', 'weather', 'lock', 'locks', 'security', 'secure', 'theft', 'safety', 'safe', 'protect', 'inspection', 'inspect', 'shelter', 'tornado', 'hurricane', 'storm', 'crisis', 'emergency', 'lighting'],
  },
  {
    id: 'industry',
    label: 'Industry & news',
    keywords: ['industry', 'shipping industry', 'port', 'ports', 'supply chain', 'logistics', 'freight', 'ocean', 'trade', 'tariff', 'tariffs', 'delay', 'delays', 'shortage', 'market', 'trends', 'trend', 'news', 'history', 'evolution', 'innovation', 'innovative', 'economy', 'economic', 'emission', 'emissions', 'regulations', 'rules', 'manufacturing', 'future', 'ahead'],
  },
]

export type BlogCity = { id: string; label: string; /** Forms a title uses; the label is always one. */ names?: readonly string[] }

/**
 * Cities a post title can name: the depot cities and the GBP locations. Only
 * cities with at least one post appear as a filter option, so listing one
 * that no title names yet costs nothing.
 */
export const BLOG_CITIES: readonly BlogCity[] = [
  { id: 'atlanta', label: 'Atlanta' },
  { id: 'baltimore', label: 'Baltimore' },
  { id: 'charleston', label: 'Charleston' },
  { id: 'charlotte', label: 'Charlotte' },
  { id: 'chicago', label: 'Chicago' },
  { id: 'cincinnati', label: 'Cincinnati' },
  { id: 'cleveland', label: 'Cleveland' },
  { id: 'columbus', label: 'Columbus' },
  { id: 'dallas', label: 'Dallas' },
  { id: 'denver', label: 'Denver' },
  { id: 'el-paso', label: 'El Paso' },
  { id: 'houston', label: 'Houston' },
  { id: 'jacksonville', label: 'Jacksonville' },
  { id: 'las-vegas', label: 'Las Vegas' },
  { id: 'los-angeles', label: 'Los Angeles' },
  { id: 'miami', label: 'Miami' },
  { id: 'nashville', label: 'Nashville' },
  { id: 'new-york', label: 'New York', names: ['new york', 'nyc'] },
  { id: 'newark', label: 'Newark' },
  { id: 'oakland', label: 'Oakland' },
  { id: 'phoenix', label: 'Phoenix' },
  { id: 'san-diego', label: 'San Diego' },
  { id: 'temecula', label: 'Temecula' },
  { id: 'wildomar', label: 'Wildomar' },
  { id: 'winnipeg', label: 'Winnipeg' },
]
