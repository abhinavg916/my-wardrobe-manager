/**
 * Wardrobe gaps: the core essentials missing from the wardrobe, judged on the closet and the
 * wishlist together (a wishlist piece will be bought soon, so it already fills its gap).
 *
 * Only essentials that get most occasions dressed count: headwear, upper and lower wear,
 * footwear, innerwear, everyday accessories, and what keeps clothes fresh and clean. Nothing
 * aspirational. Each gap is ranked by how much it matters and carries a practical tip:
 *   - must: without it some days can't be dressed (plain tees, a light shirt, dark jeans,
 *     smart shoes, a week of underwear and socks…),
 *   - should: makes everyday dressing and care easier (a cap, a layer, gym shoes, a belt, a
 *     lint roller, detergent for darks…),
 *   - could: finishing touches (sunglasses, a watch, a steamer…).
 * Care checks only apply when they're relevant (shoe trees once there are leather shoes,
 * suede care once there's suede). Within a rank the list keeps the order below.
 */
import { sumBy } from 'es-toolkit'
import type { Category, Item } from '../model/schema.ts'
import { profileLookup } from '../stylist/context.ts'
import type { GarmentProfile } from '../stylist/garment.ts'

export const GAP_PRIORITIES = ['must', 'should', 'could'] as const
export type GapPriority = (typeof GAP_PRIORITIES)[number]

export const GAP_AREAS = [
  'headwear',
  'upper',
  'lower',
  'footwear',
  'innerwear',
  'accessories',
  'freshness',
  'laundry',
] as const
export type GapArea = (typeof GAP_AREAS)[number]

/** Categories (in the accessories group) that hold care and laundry essentials. */
export const CARE_CATEGORY = 'Garment care'
export const LAUNDRY_CATEGORY = 'Laundry & cleaning'

export type WardrobeGap = {
  id: string
  priority: GapPriority
  area: GapArea
  /** What to get: "Dark straight-leg jeans". */
  title: string
  /** A practical tip, in one line. */
  tip: string
  /** How to put it on the wishlist: a name and the category it belongs in. */
  suggestion: { name: string; category: string }
}

/** A piece as the checks see it: its profile, its category's name and its searchable text. */
type Piece = GarmentProfile & { categoryName: string; text: string }

type Check = Omit<WardrobeGap, 'title'> & {
  title: string | ((pieces: readonly Piece[]) => string)
  /** True when the check doesn't apply to this wardrobe (no leather shoes to keep in shape…). */
  skip?: (pieces: readonly Piece[]) => boolean
  covered: (pieces: readonly Piece[]) => boolean
}

const inCategory =
  (...names: string[]) =>
  (p: Piece) =>
    names.includes(p.categoryName)
const mentions =
  (...words: string[]) =>
  (p: Piece) =>
    words.some((word) => p.text.includes(word))
const plainTee = (p: Piece) => p.noun === 'tee' && !p.patterned
const collared = (p: Piece) =>
  p.neckline === 'collar' || p.neckline === 'camp-collar' || p.neckline === 'open-collar'
const quantity = (pieces: readonly Piece[], test: (p: Piece) => boolean) =>
  sumBy(pieces.filter(test), (p) => p.item.quantity)

const WEEK = 7
const underwear = inCategory('underwear')
const socks = inCategory('socks')
const care =
  (...words: string[]) =>
  (p: Piece) =>
    inCategory(CARE_CATEGORY.toLowerCase(), LAUNDRY_CATEGORY.toLowerCase())(p) &&
    mentions(...words)(p)

const CHECKS: Check[] = [
  {
    id: 'white-tee',
    priority: 'must',
    area: 'upper',
    title: 'A plain white tee',
    tip: 'Buy two: it’s the base under every open shirt and overshirt.',
    suggestion: { name: 'Plain white tee', category: 'T-shirts' },
    covered: (pieces) =>
      pieces.some((p) => plainTee(p) && (p.family === 'white' || p.family === 'cream')),
  },
  {
    id: 'dark-tee',
    priority: 'must',
    area: 'upper',
    title: 'A plain black or navy tee',
    tip: 'Works on street days and under a jacket at night.',
    suggestion: { name: 'Plain black tee', category: 'T-shirts' },
    covered: (pieces) =>
      pieces.some((p) => plainTee(p) && (p.family === 'black' || p.family === 'navy')),
  },
  {
    id: 'light-shirt',
    priority: 'must',
    area: 'upper',
    title: 'A white or light-blue button-up shirt',
    tip: 'Covers office days and events; wear it open over a tee at the weekend.',
    suggestion: { name: 'White Oxford shirt', category: 'Shirts' },
    covered: (pieces) => pieces.some((p) => p.noun === 'shirt' && !p.patterned && p.value >= 0.65),
  },
  {
    id: 'dark-jeans',
    priority: 'must',
    area: 'lower',
    title: 'Dark straight-leg jeans',
    tip: 'Dark denim dresses up for evenings; wash it inside out in cold water.',
    suggestion: { name: 'Dark indigo jeans', category: 'Jeans' },
    covered: (pieces) => pieces.some((p) => p.bottom === 'jeans' && p.value <= 0.35),
  },
  {
    id: 'neutral-chinos',
    priority: 'must',
    area: 'lower',
    title: 'Neutral chinos',
    tip: 'For office and smart-casual days when jeans feel too casual.',
    suggestion: { name: 'Beige chinos', category: 'Chinos & trousers' },
    covered: (pieces) =>
      pieces.some(
        (p) =>
          (p.bottom === 'chinos' || p.bottom === 'tailored' || p.bottom === 'linen') &&
          p.family !== undefined &&
          ['black', 'grey', 'white', 'cream', 'beige', 'brown', 'navy', 'olive'].includes(p.family),
      ),
  },
  {
    id: 'white-sneakers',
    priority: 'must',
    area: 'footwear',
    title: 'White sneakers',
    tip: 'Go with every casual look; wipe the soles after each wear.',
    suggestion: { name: 'White leather sneakers', category: 'Sneakers' },
    covered: (pieces) =>
      pieces.some((p) => (p.shoe === 'sneaker' || p.shoe === 'court') && p.value >= 0.75),
  },
  {
    id: 'smart-shoes',
    priority: 'must',
    area: 'footwear',
    title: 'Smart shoes: loafers or derbies',
    tip: 'For office, dinners and events; brown goes with more than black.',
    suggestion: { name: 'Brown leather loafers', category: 'Loafers' },
    covered: (pieces) =>
      pieces.some((p) => p.shoe === 'loafer' || p.shoe === 'formal' || p.shoe === 'chelsea'),
  },
  {
    id: 'underwear',
    priority: 'must',
    area: 'innerwear',
    title: (pieces) => `Underwear for a full week (${quantity(pieces, underwear)} of ${WEEK})`,
    tip: 'Seven pairs means laundry once a week; replace them every 6 to 12 months.',
    suggestion: { name: 'Cotton trunks', category: 'Underwear' },
    covered: (pieces) => quantity(pieces, underwear) >= WEEK,
  },
  {
    id: 'socks',
    priority: 'must',
    area: 'innerwear',
    title: (pieces) => `Socks for a full week (${quantity(pieces, socks)} of ${WEEK})`,
    tip: 'Black and white cotton pairs cover every shoe you own.',
    suggestion: { name: 'Cotton crew socks', category: 'Socks' },
    covered: (pieces) => quantity(pieces, socks) >= WEEK,
  },
  {
    id: 'cap',
    priority: 'should',
    area: 'headwear',
    title: 'A plain cap',
    tip: 'Keeps the sun off on beach and travel days.',
    suggestion: { name: 'Plain navy cap', category: 'Caps & hats' },
    covered: (pieces) => pieces.some((p) => p.noun === 'cap' && !mentions('beanie')(p)),
  },
  {
    id: 'evening-top',
    priority: 'should',
    area: 'upper',
    title: 'A dark collared top for evenings',
    tip: 'A black polo or shirt covers dinners and parties.',
    suggestion: { name: 'Black knit polo', category: 'Polos' },
    covered: (pieces) => pieces.some((p) => p.slot === 'top' && collared(p) && p.value <= 0.35),
  },
  {
    id: 'layer',
    priority: 'should',
    area: 'upper',
    title: 'A light jacket or overshirt',
    tip: 'For cool evenings and air-conditioned rooms.',
    suggestion: { name: 'Navy overshirt', category: 'Overshirts' },
    covered: (pieces) => pieces.some((p) => p.slot === 'layer'),
  },
  {
    id: 'shorts',
    priority: 'should',
    area: 'lower',
    title: 'Shorts',
    tip: 'For summer, home and the beach.',
    suggestion: { name: 'Beige chino shorts', category: 'Shorts' },
    covered: (pieces) => pieces.some((p) => p.bottom === 'shorts'),
  },
  {
    id: 'joggers',
    priority: 'should',
    area: 'lower',
    title: 'Joggers or track pants',
    tip: 'For the gym, travel and lazy days at home.',
    suggestion: { name: 'Black joggers', category: 'Joggers & track pants' },
    covered: (pieces) => pieces.some(inCategory('joggers & track pants')),
  },
  {
    id: 'sports-shoes',
    priority: 'should',
    area: 'footwear',
    title: 'Sports shoes',
    tip: 'Gym and running shoes last longer when they’re only used for training.',
    suggestion: { name: 'Running shoes', category: 'Sports shoes' },
    covered: (pieces) => pieces.some(inCategory('sports shoes')),
  },
  {
    id: 'sandals',
    priority: 'should',
    area: 'footwear',
    title: 'Sandals or slides',
    tip: 'For home, the beach and rainy days.',
    suggestion: { name: 'Slides', category: 'Sandals & slides' },
    covered: (pieces) => pieces.some(inCategory('sandals & slides')),
  },
  {
    id: 'vests',
    priority: 'should',
    area: 'innerwear',
    title: 'Undershirts',
    tip: 'Keep sweat off shirts and stop light shirts looking sheer.',
    suggestion: { name: 'White cotton vests', category: 'Vests' },
    covered: (pieces) => pieces.some(inCategory('vests')),
  },
  {
    id: 'no-show-socks',
    priority: 'should',
    area: 'innerwear',
    title: 'No-show socks',
    tip: 'For loafers and low sneakers.',
    suggestion: { name: 'No-show socks', category: 'Socks' },
    skip: (pieces) => !pieces.some((p) => p.shoe === 'loafer' || p.shoe === 'court'),
    covered: (pieces) => pieces.some((p) => socks(p) && mentions('no-show', 'invisible')(p)),
  },
  {
    id: 'belt',
    priority: 'should',
    area: 'accessories',
    title: 'A brown leather belt',
    tip: 'Match it to your shoes; a reversible black and brown belt covers both.',
    suggestion: { name: 'Brown leather belt', category: 'Belts' },
    covered: (pieces) => pieces.some(inCategory('belts')),
  },
  {
    id: 'lint-roller',
    priority: 'should',
    area: 'freshness',
    title: 'A lint roller',
    tip: 'Dark clothes pick up lint; roll them before you head out.',
    suggestion: { name: 'Lint roller', category: CARE_CATEGORY },
    covered: (pieces) => pieces.some(care('lint')),
  },
  {
    id: 'hangers',
    priority: 'should',
    area: 'freshness',
    title: 'Wooden or velvet hangers',
    tip: 'Keep shirt and jacket shoulders in shape; fold knits instead.',
    suggestion: { name: 'Wooden hangers', category: CARE_CATEGORY },
    covered: (pieces) => pieces.some(care('hanger')),
  },
  {
    id: 'shoe-trees',
    priority: 'should',
    area: 'freshness',
    title: 'Cedar shoe trees',
    tip: 'They soak up moisture and keep leather shoes in shape.',
    suggestion: { name: 'Cedar shoe trees', category: CARE_CATEGORY },
    skip: (pieces) =>
      !pieces.some((p) => p.shoe === 'loafer' || p.shoe === 'formal' || p.shoe === 'chelsea'),
    covered: (pieces) => pieces.some(care('shoe tree')),
  },
  {
    id: 'dark-detergent',
    priority: 'should',
    area: 'laundry',
    title: 'Detergent for darks',
    tip: 'Stops black and navy fading; wash them inside out on cold.',
    suggestion: { name: 'Detergent for darks', category: LAUNDRY_CATEGORY },
    skip: (pieces) => pieces.filter((p) => p.value <= 0.3).length < 5,
    covered: (pieces) => pieces.some(care('detergent')),
  },
  {
    id: 'stain-remover',
    priority: 'should',
    area: 'laundry',
    title: 'A stain remover pen',
    tip: 'Treat stains the same day, before they set.',
    suggestion: { name: 'Stain remover pen', category: LAUNDRY_CATEGORY },
    covered: (pieces) => pieces.some(care('stain')),
  },
  {
    id: 'laundry-bags',
    priority: 'should',
    area: 'laundry',
    title: 'Mesh laundry bags',
    tip: 'Protect knits and delicates in the machine.',
    suggestion: { name: 'Mesh laundry bags', category: LAUNDRY_CATEGORY },
    covered: (pieces) => pieces.some(care('laundry bag', 'mesh bag')),
  },
  {
    id: 'sneaker-cleaner',
    priority: 'should',
    area: 'laundry',
    title: 'A sneaker cleaning kit',
    tip: 'A quick weekly clean keeps white soles white.',
    suggestion: { name: 'Sneaker cleaning kit', category: LAUNDRY_CATEGORY },
    skip: (pieces) =>
      !pieces.some((p) => (p.shoe === 'sneaker' || p.shoe === 'court') && p.value >= 0.75),
    covered: (pieces) => pieces.some(care('sneaker', 'shoe clean')),
  },
  {
    id: 'sunglasses',
    priority: 'could',
    area: 'accessories',
    title: 'Sunglasses',
    tip: 'For the beach and bright summer days.',
    suggestion: { name: 'Sunglasses', category: 'Sunglasses' },
    covered: (pieces) => pieces.some(inCategory('sunglasses')),
  },
  {
    id: 'watch',
    priority: 'could',
    area: 'accessories',
    title: 'A simple watch',
    tip: 'One clean watch dresses up any look.',
    suggestion: { name: 'Simple watch', category: 'Watches' },
    covered: (pieces) => pieces.some(inCategory('watches')),
  },
  {
    id: 'day-bag',
    priority: 'could',
    area: 'accessories',
    title: 'A day bag or backpack',
    tip: 'For travel and everyday carry.',
    suggestion: { name: 'Backpack', category: 'Bags' },
    covered: (pieces) => pieces.some(inCategory('bags')),
  },
  {
    id: 'suede-care',
    priority: 'could',
    area: 'laundry',
    title: 'A suede brush and protector spray',
    tip: 'Spray suede before the first wear; brush it once it’s dry.',
    suggestion: { name: 'Suede brush and protector', category: LAUNDRY_CATEGORY },
    skip: (pieces) => !pieces.some((p) => p.texture === 'suede'),
    covered: (pieces) => pieces.some(care('suede')),
  },
  {
    id: 'steamer',
    priority: 'could',
    area: 'freshness',
    title: 'A handheld steamer',
    tip: 'Takes creases out of linen and shirts without an ironing board.',
    suggestion: { name: 'Handheld steamer', category: CARE_CATEGORY },
    skip: (pieces) => !pieces.some((p) => p.fabric?.textile === 'linen'),
    covered: (pieces) => pieces.some(care('steam', 'iron')),
  },
]

function piecesOf(items: readonly Item[], categories: readonly Category[]): Piece[] {
  const profileOf = profileLookup(categories)
  const names = new Map(categories.map((entry) => [entry.id, entry.name.toLowerCase()]))
  return items
    .filter((item) => item.status !== 'retired')
    .map((item) => ({
      ...profileOf(item),
      categoryName: names.get(item.categoryId) ?? '',
      text: [item.name, item.productName ?? '', ...item.tags].join(' ').toLowerCase(),
    }))
}

/** Essentials missing from the closet plus the wishlist, most important first. */
export function wardrobeGaps(
  items: readonly Item[],
  categories: readonly Category[],
): WardrobeGap[] {
  const pieces = piecesOf(items, categories)
  return CHECKS.filter((check) => !check.skip?.(pieces) && !check.covered(pieces))
    .sort((a, b) => GAP_PRIORITIES.indexOf(a.priority) - GAP_PRIORITIES.indexOf(b.priority))
    .map(({ id, priority, area, title, tip, suggestion }) => ({
      id,
      priority,
      area,
      title: typeof title === 'function' ? title(pieces) : title,
      tip,
      suggestion,
    }))
}

/** How much each rank counts towards the essentials coverage. */
const PRIORITY_WEIGHTS: Record<GapPriority, number> = { must: 3, should: 2, could: 1 }

export type EssentialsCoverage = {
  /** 0..1, weighted by rank: a missing must costs three times a missing could. */
  value: number
  covered: number
  total: number
}

/** How many of the essentials that apply to these pieces they already cover. */
export function essentialsCoverage(
  items: readonly Item[],
  categories: readonly Category[],
): EssentialsCoverage {
  const pieces = piecesOf(items, categories)
  const checks = CHECKS.filter((check) => !check.skip?.(pieces))
  const done = checks.filter((check) => check.covered(pieces))
  const weigh = (list: readonly Check[]) => sumBy(list, (check) => PRIORITY_WEIGHTS[check.priority])
  const total = weigh(checks)
  return {
    value: total === 0 ? 1 : weigh(done) / total,
    covered: done.length,
    total: checks.length,
  }
}
