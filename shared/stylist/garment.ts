/**
 * Garment profiles: what the stylist reads off a piece beyond its stored fields.
 *
 * Silhouette and proportion details (collar, structure, hem, rise, leg shape, fabric weight)
 * aren't stored. They're derived from the category, fit, sleeve, materials, product name and
 * notes, which the curation guide keeps descriptive ("Button-down collar, chest pocket",
 * "Mid-waist", "Boxy fit"). When a guess is wrong, an item attribute with the same name pins it:
 * Neckline, Rise, Leg, Length, Weight, Stripes, Formality (1–5) or Fabric (see fabrics/read-fabric.ts).
 */
import type { FabricProfile } from '../fabrics/read-fabric.ts'
import { fabricOf } from '../fabrics/read-fabric.ts'
import type { FabricWeight } from '../fabrics/taxonomy.ts'
import { TEXTILE_TRAITS } from '../fabrics/taxonomy.ts'
import type { Category, CategoryGroup, ColorFamily, Item } from '../model/schema.ts'

export type { FabricWeight } from '../fabrics/taxonomy.ts'

export type Slot = 'top' | 'layer' | 'bottom' | 'shoes' | 'accessory' | 'other'
/** Pieces that never go into a styled everyday or evening look. */
export type Specialist = 'sport' | 'swim' | 'sleep' | 'ethnic' | 'innerwear'
export type Neckline =
  'collar' | 'camp-collar' | 'open-collar' | 'band' | 'zip' | 'v-neck' | 'henley' | 'crew'
export type Texture =
  'smooth' | 'knit' | 'linen' | 'denim' | 'leather' | 'suede' | 'wool' | 'technical'
export type TopLength = 'cropped' | 'hip' | 'long'
export type Rise = 'low' | 'mid' | 'high'
export type Leg = 'slim' | 'regular' | 'straight' | 'relaxed' | 'wide'
export type LegLength = 'full' | 'ankle' | 'knee' | 'above-knee'
export type Stripes = 'vertical' | 'horizontal'
export type ShoeKind =
  | 'sneaker'
  | 'chunky'
  | 'court'
  | 'suede-sneaker'
  | 'loafer'
  | 'formal'
  | 'chelsea'
  | 'boot'
  | 'sandal'
export type BottomKind =
  'jeans' | 'chinos' | 'tailored' | 'linen' | 'drawstring' | 'shorts' | 'joggers'

export type GarmentProfile = {
  item: Item
  group: CategoryGroup | undefined
  /** Singular, lower-case noun for sentences: "tee", "overshirt", "jeans". */
  noun: string
  slot: Slot
  specialist?: Specialist
  neckline?: Neckline
  /** -1..2: how much it builds the shoulder line (standing collars, pockets, structure, boxy cuts). */
  shoulder: number
  /** 0..2: how likely it is to cling to the torso (slim cuts, stretch, thin jersey). */
  cling: number
  /** A ribbed or banded hem that can gather at the waist. */
  bandedHem: boolean
  weight: FabricWeight
  /** Textile, fibres and blend; undefined for things that aren't cloth (sunglasses). */
  fabric?: FabricProfile
  /** 0..1: how freely air moves through it. */
  breathable: number
  /** 0..1: how warm it is. */
  warmth: number
  texture: Texture
  structured: boolean
  topLength?: TopLength
  rise?: Rise
  leg?: Leg
  legLength?: LegLength
  stripes?: Stripes
  /** Striped, checked, printed or graphic. */
  patterned: boolean
  textured: boolean
  /** 1 (gym) to 5 (formal). */
  formality: number
  /** 0..1 each: how street, resort or evening the piece reads. */
  street: number
  resort: number
  evening: number
  /** 0 (black) to 1 (white): perceived lightness of the main colour. */
  value: number
  family: ColorFamily | undefined
  tone: 'warm' | 'cool' | 'neutral'
  shoe?: ShoeKind
  bottom?: BottomKind
  /** Bottoms: an elastic or drawstring waist gives; rigid denim doesn't. */
  waistband?: 'elastic' | 'rigid' | 'standard'
}

const FAMILY_VALUES: Record<ColorFamily, number> = {
  black: 0.08,
  grey: 0.5,
  white: 0.95,
  cream: 0.9,
  beige: 0.76,
  brown: 0.3,
  navy: 0.18,
  blue: 0.55,
  green: 0.45,
  olive: 0.4,
  red: 0.45,
  pink: 0.75,
  orange: 0.6,
  yellow: 0.85,
  purple: 0.35,
  multi: 0.5,
}

const WARM_FAMILIES: ReadonlySet<ColorFamily> = new Set([
  'brown',
  'beige',
  'cream',
  'olive',
  'red',
  'orange',
  'yellow',
  'pink',
])
const COOL_FAMILIES: ReadonlySet<ColorFamily> = new Set(['navy', 'blue', 'green', 'purple'])

const NOUNS: Record<string, string> = {
  't-shirts': 'tee',
  polos: 'polo',
  shirts: 'shirt',
  'sweaters & knits': 'knit',
  'hoodies & sweatshirts': 'sweatshirt',
  kurtas: 'kurta',
  jeans: 'jeans',
  'chinos & trousers': 'trousers',
  cargos: 'cargos',
  'joggers & track pants': 'joggers',
  shorts: 'shorts',
  pyjamas: 'pyjamas',
  jackets: 'jacket',
  overshirts: 'overshirt',
  blazers: 'blazer',
  sneakers: 'sneakers',
  'sports shoes': 'trainers',
  'formal shoes': 'formal shoes',
  loafers: 'loafers',
  boots: 'boots',
  'sandals & slides': 'sandals',
  juttis: 'juttis',
  'caps & hats': 'cap',
  sunglasses: 'sunglasses',
  bags: 'bag',
  belts: 'belt',
  watches: 'watch',
}

const SLOTS: Record<CategoryGroup, Slot> = {
  tops: 'top',
  outerwear: 'layer',
  bottoms: 'bottom',
  footwear: 'shoes',
  accessories: 'accessory',
  innerwear: 'other',
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

/** Perceived lightness (CIE L*, scaled to 0–1) of a #rrggbb colour. */
export function lightness(hex: string | undefined): number | undefined {
  const digits = hex ? /^#?([0-9a-f]{6})$/i.exec(hex.trim())?.[1] : undefined
  if (!digits) return undefined
  const rgb = Number.parseInt(digits, 16)
  const linear = (shift: number) => {
    const channel = ((rgb >> shift) & 0xff) / 255
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  }
  const y = 0.2126 * linear(16) + 0.7152 * linear(8) + 0.0722 * linear(0)
  return (y > 0.008856 ? 116 * Math.cbrt(y) - 16 : 903.3 * y) / 100
}

/** An attribute that pins a derived value, matched by name regardless of case. */
function pinned<T extends string>(item: Item, key: string, allowed: readonly T[]): T | undefined {
  for (const [name, value] of Object.entries(item.attributes)) {
    if (name.trim().toLowerCase() !== key) continue
    const wanted = value.trim().toLowerCase()
    return allowed.find((option) => option === wanted)
  }
  return undefined
}

function pinnedNumber(item: Item, key: string): number | undefined {
  for (const [name, value] of Object.entries(item.attributes)) {
    if (name.trim().toLowerCase() !== key) continue
    const number = Number(value)
    return Number.isFinite(number) ? clamp(number, 1, 5) : undefined
  }
  return undefined
}

const NECKLINES: readonly Neckline[] = [
  'collar',
  'camp-collar',
  'open-collar',
  'band',
  'zip',
  'v-neck',
  'henley',
  'crew',
]

export function garmentProfile(item: Item, category: Category | undefined): GarmentProfile {
  const group = category?.group
  const categoryName = category?.name.toLowerCase() ?? ''
  const materials = item.materials.map((material) => material.toLowerCase())
  const text = [item.name, item.productName ?? '', item.notes ?? '', ...item.tags, ...materials]
    .join(' ')
    .toLowerCase()
  const has = (...words: string[]) => words.some((word) => text.includes(word))
  const made = (...words: string[]) => words.some((word) => materials.includes(word))
  const slot: Slot = group ? SLOTS[group] : 'other'
  const fit = item.fit
  const family = item.colors[0]?.family
  const value = lightness(item.colors[0]?.hex) ?? (family ? FAMILY_VALUES[family] : 0.5)

  let specialist: Specialist | undefined
  if (group === 'innerwear') specialist = 'innerwear'
  else if (categoryName === 'pyjamas') specialist = 'sleep'
  else if (categoryName === 'kurtas' || categoryName === 'juttis') specialist = 'ethnic'
  else if (has('swim')) specialist = 'swim'
  else if (categoryName === 'sports shoes' || has('quick-dry', 'hiking', 'track pant'))
    specialist = 'sport'

  const elastane = Number(/(\d+)%\s*elastane/.exec(text)?.[1] ?? 0)
  const stretchy = elastane >= 3 || has('stretch', 'skinny')
  const leather = made('leather', 'faux leather') || has('leather effect', 'polyurethane')
  const suede = made('suede', 'faux suede')
  const wool = made('wool') || (made('cashmere') && !made('cotton'))
  const linen = made('linen')
  const openKnit = has('open-knit', 'open knit')
  const seersucker = has('seersucker')
  const denim = made('denim') || categoryName === 'jeans'
  const fabric = fabricOf(item, category)
  const cloth = fabric && TEXTILE_TRAITS[fabric.textile]
  const structured =
    (cloth?.structure === 2 && slot !== 'shoes') ||
    has('oxford', 'twill', 'rigid') ||
    leather ||
    suede ||
    denim ||
    ['overshirts', 'jackets', 'blazers'].includes(categoryName)

  const texture: Texture = leather
    ? 'leather'
    : suede
      ? 'suede'
      : wool
        ? 'wool'
        : denim
          ? 'denim'
          : linen || seersucker
            ? 'linen'
            : made('knit') || has('knit', 'waffle')
              ? 'knit'
              : made('polyester', 'synthetic', 'mesh')
                ? 'technical'
                : 'smooth'

  let neckline: Neckline | undefined
  if (slot === 'top') {
    neckline = pinned(item, 'neckline', NECKLINES)
    if (!neckline) {
      if (has('v-neck')) neckline = 'v-neck'
      else if (has('henley')) neckline = 'henley'
      else if (has('zip')) neckline = 'zip'
      else if (has('camp collar', 'camp-collar', 'bowling collar', 'resort collar'))
        neckline = 'camp-collar'
      else if (has('mandarin', 'band collar', 'grandad')) neckline = 'band'
      else if (has('open collar', 'open-collar')) neckline = 'open-collar'
      else if (categoryName === 'shirts' || categoryName === 'polos' || has('collar'))
        neckline = 'collar'
      else neckline = 'crew'
    }
  }

  let shoulder = 0
  let cling = 0
  if (slot === 'top' || slot === 'layer') {
    shoulder += {
      collar: 0.8,
      'camp-collar': 0.7,
      'open-collar': 0.6,
      zip: 0.6,
      band: 0.4,
      henley: 0.3,
      'v-neck': 0.3,
      crew: 0,
    }[neckline ?? 'crew']
    if (has('chest pocket')) shoulder += 0.3
    if (structured) shoulder += 0.4
    if (slot === 'layer') shoulder += 0.6
    if (fit === 'boxy') shoulder += 0.4
    else if (fit === 'relaxed') shoulder -= 0.4
    else if (fit === 'oversized') shoulder -= 0.8
    else if (fit === 'slim') shoulder -= 0.2

    if (fit === 'slim') cling += 1
    if (stretchy) cling += 0.6
    if (made('viscose') || has('viscose')) cling += 0.4
    if (categoryName === 't-shirts' && !has('waffle', 'heavyweight')) cling += 0.5
    if (openKnit || linen) cling -= 0.3
    if (has('oxford')) cling -= 0.4
    if (fit === 'boxy') cling -= 0.6
    else if (fit === 'relaxed' || fit === 'oversized') cling -= 0.4
  }

  const pinnedWeight = pinned(item, 'weight', ['light', 'mid', 'heavy'] as const)
  const weight: FabricWeight =
    pinnedWeight ??
    (linen ||
    seersucker ||
    openKnit ||
    has('lightweight', 'mesh', 'quick-dry') ||
    categoryName === 't-shirts'
      ? 'light'
      : denim || leather || suede || has('corduroy') || ['jackets', 'boots'].includes(categoryName)
        ? 'heavy'
        : 'mid')

  const breathability: Record<string, number> = {
    linen: 1,
    hemp: 0.8,
    cotton: 0.6,
    knit: 0.5,
    denim: 0.4,
    wool: 0.35,
    cashmere: 0.35,
    synthetic: 0.3,
    polyester: 0.25,
    mesh: 0.8,
    leather: 0.15,
    'faux leather': 0.15,
    suede: 0.15,
    'faux suede': 0.15,
  }
  const known = materials.flatMap((material) => {
    const score = breathability[material]
    return score === undefined ? [] : [score]
  })
  let breathable = known.length ? known.reduce((a, b) => a + b, 0) / known.length : 0.5
  if (openKnit || seersucker) breathable = Math.max(breathable, 0.9)
  if (has('quick-dry')) breathable = Math.max(breathable, 0.75)

  let warmth = 0.3
  if (wool) warmth = 0.9
  else if (categoryName === 'jackets') warmth = 0.8
  else if (categoryName === 'sweaters & knits' || categoryName === 'hoodies & sweatshirts')
    warmth = 0.7
  else if (categoryName === 'overshirts') warmth = leather ? 0.7 : 0.55
  else if (denim) warmth = 0.5
  else if (linen) warmth = 0.1
  if (item.sleeve === 'full' && slot === 'top') warmth = Math.min(1, warmth + 0.15)

  let topLength: TopLength | undefined
  if (slot === 'top' || slot === 'layer') {
    topLength =
      pinned(item, 'length', ['cropped', 'hip', 'long'] as const) ??
      (has('cropped') || fit === 'boxy'
        ? 'cropped'
        : has('longline') || (fit === 'relaxed' && categoryName === 'shirts')
          ? 'long'
          : 'hip')
  }

  let bottom: BottomKind | undefined
  let rise: Rise | undefined
  let leg: Leg | undefined
  let legLength: LegLength | undefined
  if (slot === 'bottom') {
    bottom =
      categoryName === 'jeans'
        ? 'jeans'
        : categoryName === 'shorts'
          ? 'shorts'
          : categoryName === 'cargos' || categoryName === 'joggers & track pants'
            ? 'joggers'
            : wool
              ? 'tailored'
              : has('drawstring')
                ? 'drawstring'
                : linen && !made('cotton')
                  ? 'linen'
                  : 'chinos'
    rise =
      pinned(item, 'rise', ['low', 'mid', 'high'] as const) ??
      (has('high-rise', 'high rise', 'high waist', 'high-waist')
        ? 'high'
        : has('low-rise', 'low rise', 'low waist')
          ? 'low'
          : 'mid')
    leg =
      pinned(item, 'leg', ['slim', 'regular', 'straight', 'relaxed', 'wide'] as const) ??
      (has('wide', 'baggy') || fit === 'oversized'
        ? 'wide'
        : fit === 'slim' || has('skinny')
          ? 'slim'
          : fit === 'straight'
            ? 'straight'
            : fit === 'relaxed'
              ? 'relaxed'
              : 'regular')
    legLength =
      pinned(item, 'length', ['full', 'ankle', 'knee', 'above-knee'] as const) ??
      (bottom === 'shorts'
        ? has('bermuda', 'mid-length')
          ? 'knee'
          : 'above-knee'
        : has('ankle', 'cropped')
          ? 'ankle'
          : 'full')
  }

  let shoe: ShoeKind | undefined
  if (slot === 'shoes' && !specialist) {
    if (categoryName === 'loafers') shoe = 'loafer'
    else if (categoryName === 'formal shoes') shoe = 'formal'
    else if (categoryName === 'boots') shoe = has('chelsea') ? 'chelsea' : 'boot'
    else if (categoryName === 'sandals & slides') shoe = 'sandal'
    else if (suede) shoe = 'suede-sneaker'
    else if (has('chunky', 'rs surge', 'c-block')) shoe = 'chunky'
    else if (has('court', 'air force', 'trainers', 'caven', 'ca match')) shoe = 'court'
    else shoe = 'sneaker'
  }

  const patterned = ['striped', 'checked', 'printed', 'graphic'].includes(item.pattern ?? '')
  const textured =
    item.pattern === 'textured' ||
    openKnit ||
    seersucker ||
    has('waffle') ||
    (cloth?.texture === 2 && slot !== 'shoes' && slot !== 'accessory')
  let stripes: Stripes | undefined
  if (item.pattern === 'striped' || seersucker) {
    stripes =
      pinned(item, 'stripes', ['vertical', 'horizontal'] as const) ??
      (categoryName === 'shirts' || slot === 'bottom' || seersucker ? 'vertical' : 'horizontal')
  }

  const formality = pinnedNumber(item, 'formality') ?? baseFormality()
  function baseFormality(): number {
    switch (categoryName) {
      case 't-shirts':
        return has('henley', 'waffle', 'seersucker') ? 2.25 : 2
      case 'polos':
        return wool ? 3.75 : openKnit || linen ? 2.75 : 3
      case 'shirts':
        return has('oxford') ? 3.25 : neckline === 'camp-collar' ? 2.5 : linen ? 2.75 : 3
      case 'sweaters & knits':
        return wool ? 3.5 : 3
      case 'hoodies & sweatshirts':
        return 1.75
      case 'overshirts':
        return leather ? 3 : 2.75
      case 'jackets':
        return has('varsity') ? 2 : has('bomber') ? 2.5 : 3.25
      case 'blazers':
        return 4.5
      case 'jeans':
        return has('ripped', 'acid')
          ? 1.75
          : value <= 0.3 || has('raw', 'indigo')
            ? 2.75
            : value >= 0.85
              ? 2.5
              : 2.25
      case 'chinos & trousers':
        return bottom === 'tailored'
          ? 4
          : has('pleated')
            ? 3.25
            : bottom === 'drawstring'
              ? 2.25
              : bottom === 'linen'
                ? 2.75
                : 3
      case 'shorts':
        return linen ? 2 : 1.5
      case 'cargos':
      case 'joggers & track pants':
        return 1.25
      case 'loafers':
        return 4
      case 'formal shoes':
        return has('oxford') ? 4.5 : 4.25
      case 'boots':
        return shoe === 'chelsea' ? 3.75 : has('chukka') ? 3.25 : 2.75
      case 'sneakers':
        return shoe === 'chunky'
          ? 1.75
          : shoe === 'suede-sneaker' || (shoe === 'court' && leather)
            ? 2.5
            : shoe === 'court'
              ? 2.25
              : 2
      case 'sandals & slides':
        return 1.5
      case 'sports shoes':
        return 1
      default:
        return 2.5
    }
  }

  const light = value >= 0.75
  const dark = value <= 0.3
  let street = 0.4
  let resort = 0.4
  let evening = 0.3
  switch (slot) {
    case 'top':
      street =
        categoryName === 't-shirts'
          ? 0.65
          : categoryName === 'hoodies & sweatshirts'
            ? 1
            : neckline === 'zip'
              ? 0.5
              : 0.3
      resort =
        linen || neckline === 'camp-collar'
          ? 1
          : openKnit || seersucker
            ? 0.9
            : categoryName === 'polos'
              ? 0.7
              : wool
                ? 0.15
                : 0.5
      evening = wool
        ? 0.9
        : categoryName === 'polos' || neckline === 'henley'
          ? 0.6
          : neckline === 'camp-collar' || item.pattern === 'textured'
            ? 0.5
            : categoryName === 'sweaters & knits'
              ? 0.5
              : categoryName === 'shirts'
                ? 0.4
                : 0.25
      break
    case 'layer':
      street = has('bomber', 'varsity')
        ? 1
        : leather
          ? 1
          : categoryName === 'overshirts'
            ? 0.8
            : 0.5
      resort = suede ? 0.3 : 0.15
      evening = leather ? 0.8 : suede ? 0.7 : has('varsity') ? 0.2 : 0.45
      break
    case 'bottom':
      street =
        bottom === 'joggers'
          ? 0.9
          : bottom === 'jeans'
            ? has('ripped', 'acid')
              ? 1
              : 0.7
            : bottom === 'shorts'
              ? denim
                ? 0.6
                : 0.3
              : bottom === 'drawstring'
                ? 0.4
                : bottom === 'tailored'
                  ? 0
                  : 0.3
      resort =
        bottom === 'linen' || bottom === 'drawstring' || bottom === 'shorts'
          ? 0.9
          : made('hemp')
            ? 0.6
            : bottom === 'chinos'
              ? 0.5
              : bottom === 'jeans'
                ? 0.3
                : 0.1
      evening =
        bottom === 'tailored'
          ? 1
          : has('pleated')
            ? 0.8
            : bottom === 'chinos'
              ? 0.6
              : bottom === 'jeans'
                ? has('ripped', 'acid')
                  ? 0.3
                  : dark
                    ? 0.6
                    : 0.4
                : bottom === 'linen'
                  ? 0.5
                  : bottom === 'shorts'
                    ? 0.05
                    : 0.3
      break
    case 'shoes':
      street =
        { chunky: 1, court: 0.8, sneaker: 0.7, 'suede-sneaker': 0.6, boot: 0.8 }[shoe as string] ??
        (shoe === 'chelsea' ? 0.4 : shoe === 'sandal' ? 0.3 : 0.1)
      resort =
        shoe === 'loafer' || shoe === 'sandal'
          ? 0.8
          : shoe === 'suede-sneaker'
            ? 0.6
            : shoe === 'court' && light
              ? 0.5
              : shoe === 'boot' && suede
                ? 0.4
                : 0.2
      evening =
        shoe === 'loafer' || shoe === 'chelsea'
          ? 0.9
          : shoe === 'formal'
            ? 0.8
            : shoe === 'boot' || shoe === 'suede-sneaker'
              ? 0.5
              : shoe === 'court'
                ? 0.45
                : shoe === 'sneaker'
                  ? 0.3
                  : 0.15
      break
    case 'accessory':
      street = categoryName === 'caps & hats' ? 1 : 0.6
      resort = categoryName === 'sunglasses' ? 1 : 0.6
      evening = 0.1
      break
    default:
      break
  }
  if (fit === 'boxy') street += 0.15
  if (item.pattern === 'graphic') street += 0.2
  if (light) resort += 0.15
  evening += (0.5 - value) * 0.4

  return {
    item,
    group,
    noun: NOUNS[categoryName] ?? (categoryName || 'piece'),
    slot,
    specialist,
    neckline,
    shoulder: clamp(shoulder, -1, 2),
    cling: clamp(cling, 0, 2),
    bandedHem:
      categoryName === 'sweaters & knits' ||
      (categoryName === 'polos' && has('ribbed') && (made('knit') || has('knit'))),
    weight,
    fabric,
    breathable,
    warmth,
    texture,
    structured,
    topLength,
    rise,
    leg,
    legLength,
    stripes,
    patterned,
    textured,
    formality,
    street: clamp(street, 0, 1),
    resort: clamp(resort, 0, 1),
    evening: clamp(evening, 0, 1),
    value,
    family,
    tone:
      family && WARM_FAMILIES.has(family)
        ? 'warm'
        : family && COOL_FAMILIES.has(family)
          ? 'cool'
          : 'neutral',
    shoe,
    bottom,
    waistband:
      slot !== 'bottom'
        ? undefined
        : has('elastic', 'drawstring') || bottom === 'joggers'
          ? 'elastic'
          : denim && has('rigid')
            ? 'rigid'
            : 'standard',
  }
}

const phrases = new WeakMap<Item, string>()

const BRAND_WORDS = new Set([
  'nike',
  'adidas',
  'puma',
  'cult',
  'zara',
  'ferrari',
  'porsche',
  'delta-20',
  'uniqlo',
  'snitch',
])

/** "the white linen trousers", keeping proper nouns: "the PUMA Suede Charles F. Stead II". */
export function piece(profile: Pick<GarmentProfile, 'item'>): string {
  const cached = phrases.get(profile.item)
  if (cached) return cached
  const name = profile.item.name
  const first = name.split(' ')[0] ?? ''
  // Keep brand and model names as written ("PUMA", "Nike Air Force 1"); lower-case the rest.
  const properNoun = /[A-Z].*[A-Z]/.test(first) || BRAND_WORDS.has(first.toLowerCase())
  const phrase = `the ${properNoun ? name : name.charAt(0).toLowerCase() + name.slice(1)}`
  phrases.set(profile.item, phrase)
  return phrase
}
