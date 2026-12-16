/**
 * What each brand tier means and what a brand is at heart, for the Brands tab and the research
 * prompt. The tiers are the owner's ranking (Claude drafted them; the owner moves brands from the
 * tier list): the notes say what put a brand in a tier, a short line for under the tier letter
 * and the points behind it for the hover. A brand's core is stored when curated and otherwise
 * read off its first "known for" segment, so new brands get one straight away.
 */
import type { Brand, BrandCore, BrandRank } from '../model/schema.ts'

export type TierNote = { short: string; points: readonly string[] }

export const BRAND_RANK_NOTES: Record<BrandRank, TierNote> = {
  S: {
    short: 'Rebuy without thinking',
    points: [
      'Natural fibres and honest compositions',
      'Fits that stay true wash after wash',
      'Built to last years, not a season',
      'Core essentials that suit your style',
    ],
  },
  'A+': {
    short: 'Rebuy after a fit check',
    points: [
      'Close to the top tier in what it makes',
      'Held back by one thing: price, a narrower range or fits that change by season',
      'Rebuy, checking only the fit',
    ],
  },
  A: {
    short: 'Trusted specialists',
    points: [
      'Excellent at one thing you wear: linen, knits, ethnic, gym or denim',
      'Quality worth the price',
      'Consistent sizing across pieces',
    ],
  },
  'B+': {
    short: 'Reliable for its speciality',
    points: [
      'Good at its speciality, a notch below the trusted specialists',
      'Check each piece’s fabric and fit',
      'Often best bought on sale',
    ],
  },
  B: {
    short: 'Good for a specific need',
    points: [
      'Decent quality, but a narrow range or less your style',
      'Or pricier than it should be',
      'Buy a particular piece, not a wardrobe',
    ],
  },
  C: {
    short: 'Budget and occasional',
    points: [
      'Value or fast-fashion labels',
      'Fine for trends and basics you’ll replace',
      'Quality varies from piece to piece',
    ],
  },
  D: {
    short: 'Only if nothing else',
    points: [
      'Synthetic-heavy or thin fabrics',
      'Inconsistent sizing or inflated MRPs',
      'Merch more than clothing',
    ],
  },
  E: {
    short: 'Avoid',
    points: [
      'Closed or unverifiable stores',
      'Authenticity concerns',
      'No reliable way to buy or return',
    ],
  },
}

export const UNRANKED_NOTE: TierNote = {
  short: 'Waiting for your call',
  points: ['Not ranked yet: move it to a tier from its menu'],
}

export const BRAND_CORE_LABELS: Record<BrandCore, string> = {
  formal: 'Formal',
  ethnic: 'Ethnic',
  footwear: 'Footwear',
  casual: 'Casual',
  street: 'Street',
  active: 'Active',
  smart: 'Smart casual',
  basics: 'Basics',
  accessories: 'Accessories',
}

/** What each core means, and words for what falls under it (shown on hover beside its name). */
export const BRAND_CORE_NOTES: Record<BrandCore, { short: string; keywords: string[] }> = {
  formal: {
    short: 'Office and occasion tailoring',
    keywords: ['Suits', 'blazers', 'formal shirts', 'trousers', 'ties', 'officewear'],
  },
  smart: {
    short: 'Dressed up without a suit',
    keywords: ['Linen', 'knitwear', 'polos', 'Oxford shirts', 'chinos', 'overshirts', 'partywear'],
  },
  casual: {
    short: 'Everyday wear',
    keywords: ['Tees', 'casual shirts', 'jeans and denim', 'shorts', 'cargos', 'jackets'],
  },
  street: {
    short: 'Youth and statement wear',
    keywords: ['Graphic tees', 'oversized fits', 'hoodies', 'cargos', 'drops', 'collaborations'],
  },
  active: {
    short: 'Sport, the gym and the outdoors',
    keywords: ['Gym and running wear', 'dri-fit', 'track pants', 'trekking', 'outdoor', 'travel'],
  },
  basics: {
    short: 'Plain essentials and what goes under',
    keywords: ['Plain tees', 'innerwear', 'socks', 'loungewear', 'layering pieces'],
  },
  ethnic: {
    short: 'Indian wear',
    keywords: ['Kurtas', 'Nehru jackets', 'bandhgalas', 'sherwanis', 'festive and wedding wear'],
  },
  footwear: {
    short: 'Shoes first',
    keywords: ['Sneakers', 'formal shoes', 'boots', 'loafers', 'sandals and slides'],
  },
  accessories: {
    short: 'What goes with the clothes',
    keywords: ['Eyewear', 'bags', 'belts', 'watches', 'caps'],
  },
}

/** The standard "known for" segments, grouped into the cores. */
const SEGMENT_CORES: Record<string, BrandCore> = {
  Ethnicwear: 'ethnic',
  Officewear: 'formal',
  'Smart casual': 'smart',
  Knitwear: 'smart',
  Linen: 'smart',
  Partywear: 'smart',
  Casualwear: 'casual',
  Denim: 'casual',
  Basics: 'basics',
  Innerwear: 'basics',
  Loungewear: 'basics',
  Streetwear: 'street',
  'Graphic tees': 'street',
  Gymwear: 'active',
  Sportswear: 'active',
  Running: 'active',
  Outdoor: 'active',
  Travel: 'active',
  Adventure: 'active',
  Footwear: 'footwear',
  Eyewear: 'accessories',
  Accessories: 'accessories',
}

/** The core a "known for" segment belongs to, if it's one of the standard segments. */
export const segmentCore = (segment: string): BrandCore | undefined => SEGMENT_CORES[segment]

/**
 * Segments that are a core under another name ("Officewear" is formal, "Basics" is basics). The
 * brand filter folds them into their core, so each word appears once.
 */
const CORE_NAMED_SEGMENTS = new Set([
  'Ethnicwear',
  'Officewear',
  'Smart casual',
  'Casualwear',
  'Basics',
  'Streetwear',
  'Footwear',
  'Accessories',
])

/** The core a segment is another name for, e.g. "Casualwear" → casual. */
export const coreNamedBy = (segment: string): BrandCore | undefined =>
  CORE_NAMED_SEGMENTS.has(segment) ? SEGMENT_CORES[segment] : undefined

/** The brand's core: stored, or read off its first "known for" segment that maps to one. */
export function brandCore(brand: Pick<Brand, 'core' | 'knownFor'>): BrandCore | undefined {
  if (brand.core) return brand.core
  for (const entry of brand.knownFor) {
    const core = SEGMENT_CORES[entry.segment]
    if (core) return core
  }
  return undefined
}
