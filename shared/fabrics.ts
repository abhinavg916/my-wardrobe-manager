/**
 * Fabrics: what a piece is made of (its fibres, and how they're blended) and how the cloth is
 * made (its textile: Oxford, denim, jersey, dry-fit…), plus a stylist's map of which textiles go
 * together on top and below, written for the owner's build.
 *
 * Nothing here is stored. The textile and fibres are read off the materials, product name,
 * notes, tags and category (the curation guide keeps notes like "100% cotton Oxford" and
 * "59% linen, 41% cotton"). When a guess is wrong, a "Fabric" attribute naming a textile
 * ("Oxford", "fine-knit", "Dry-fit") pins it.
 *
 * The brief behind the map (see week-plan.ts): a rectangle frame with some softness at the
 * midsection that wants broader-looking shoulders, a cleaner chest, a narrower-looking waist and
 * longer legs, in relaxed resort comfort. In cloth terms:
 *   - On top, cloth with body and surface interest (Oxford, piqué, seersucker, open knit,
 *     textured weaves, linen) stands off the body, holds the shoulder line and hides softness.
 *     Thin, slick or clingy cloth (rib, dry-fit, fluid viscose, satin) follows every contour.
 *   - Below, smooth matte cloth that hangs straight (wool suiting, rigid denim, chino twill)
 *     makes one long leg line. Bulky, shiny or clingy cloth (canvas cargos, fleece, track
 *     fabric, satin) shortens and widens it.
 *   - Together: texture and visual weight up top and smoothness below, so the eye goes to the
 *     shoulders; one shiny piece at most; both halves from the same climate; and both cloths
 *     share a dress code (no shirting with track pants).
 *   - A layer is the structure, so it should be crisper or heavier than what's under it.
 */
import type { Category, Item } from './schema.ts'

// ---------------------------------------------------------------------------------------------
// Fibres and blends

export const FIBRES = [
  'cotton',
  'linen',
  'hemp',
  'wool',
  'cashmere',
  'silk',
  'viscose',
  'modal',
  'lyocell',
  'polyester',
  'nylon',
  'acrylic',
  'elastane',
  'leather',
  'suede',
  'synthetic',
] as const
export type Fibre = (typeof FIBRES)[number]

type FibreClass = 'plant' | 'animal' | 'cellulosic' | 'synthetic' | 'stretch' | 'hide'

const FIBRE_CLASSES: Record<Fibre, FibreClass> = {
  cotton: 'plant',
  linen: 'plant',
  hemp: 'plant',
  wool: 'animal',
  cashmere: 'animal',
  silk: 'animal',
  viscose: 'cellulosic',
  modal: 'cellulosic',
  lyocell: 'cellulosic',
  polyester: 'synthetic',
  nylon: 'synthetic',
  acrylic: 'synthetic',
  synthetic: 'synthetic',
  elastane: 'stretch',
  leather: 'hide',
  suede: 'hide',
}

/** Names on labels and in notes, mapped to a fibre. */
const FIBRE_ALIASES: Record<string, Fibre> = {
  cotton: 'cotton',
  linen: 'linen',
  hemp: 'hemp',
  wool: 'wool',
  merino: 'wool',
  cashmere: 'cashmere',
  silk: 'silk',
  viscose: 'viscose',
  rayon: 'viscose',
  modal: 'modal',
  lyocell: 'lyocell',
  tencel: 'lyocell',
  polyester: 'polyester',
  nylon: 'nylon',
  polyamide: 'nylon',
  acrylic: 'acrylic',
  elastane: 'elastane',
  spandex: 'elastane',
  lycra: 'elastane',
  polyurethane: 'synthetic',
  synthetic: 'synthetic',
  mesh: 'polyester',
  leather: 'leather',
  suede: 'suede',
  'faux leather': 'synthetic',
  'faux suede': 'synthetic',
  denim: 'cotton',
}

/** How the fibres are combined: the "blends of different kinds". */
export const BLENDS = [
  'pure',
  'natural-blend',
  'stretch',
  'natural-synthetic',
  'cellulosic',
  'synthetic',
  'hide',
] as const
export type Blend = (typeof BLENDS)[number]

export const BLEND_LABELS: Record<Blend, string> = {
  pure: 'Pure natural fibre',
  'natural-blend': 'Natural blend',
  stretch: 'Natural with stretch',
  'natural-synthetic': 'Natural–synthetic blend',
  cellulosic: 'Viscose, modal or lyocell',
  synthetic: 'Synthetic',
  hide: 'Leather or suede',
}

export type FibreShare = { fibre: Fibre; share: number }

// ---------------------------------------------------------------------------------------------
// Textiles

export const TEXTILES = [
  'poplin',
  'oxford',
  'linen',
  'seersucker',
  'dobby',
  'fluid',
  'satin',
  'flannel',
  'twill',
  'denim',
  'corduroy',
  'suiting',
  'canvas',
  'shell',
  'leather',
  'suede',
  'jersey',
  'pique',
  'rib',
  'waffle',
  'fine-knit',
  'heavy-knit',
  'open-knit',
  'fleece',
  'performance',
] as const
export type Textile = (typeof TEXTILES)[number]

export type FabricWeight = 'light' | 'mid' | 'heavy'

/** What a textile does on the owner's build, worn on top or below. */
export type BodyEffect = { score: number; text: string }

export type TextileTraits = {
  label: string
  /** For sentences: "Oxford cloth", "chino twill". */
  noun: string
  kind: 'woven' | 'knit' | 'hide'
  weight: FabricWeight
  /** 0 drapes or collapses, 1 holds a soft shape, 2 crisp and structured. */
  structure: 0 | 1 | 2
  /** 0 stands off the body, 2 follows every contour. */
  cling: 0 | 1 | 2
  /** 0 matte, 2 glossy. */
  sheen: 0 | 1 | 2
  /** 0 flat, 2 pronounced surface (pucker, waffle, open knit, wales). */
  texture: 0 | 1 | 2
  /** 0..1: how freely air moves through it. */
  breathability: number
  climate: 'hot' | 'any' | 'cold'
  /** 0 gym, 1 lounge, 2 casual, 3 smart, 4 dressy. */
  dress: number
  /** Worn as a top or layer. */
  upper: BodyEffect
  /** Worn as bottoms; absent for cloth that doesn't make trousers. */
  lower?: BodyEffect
}

export const TEXTILE_TRAITS: Record<Textile, TextileTraits> = {
  poplin: {
    label: 'Poplin',
    noun: 'poplin',
    kind: 'woven',
    weight: 'light',
    structure: 1,
    cling: 0,
    sheen: 0,
    texture: 0,
    breathability: 0.65,
    climate: 'any',
    dress: 3,
    upper: { score: 0.2, text: 'Crisp poplin keeps a clean line over the chest' },
  },
  oxford: {
    label: 'Oxford cloth',
    noun: 'Oxford cloth',
    kind: 'woven',
    weight: 'mid',
    structure: 2,
    cling: 0,
    sheen: 0,
    texture: 1,
    breathability: 0.6,
    climate: 'any',
    dress: 3,
    upper: {
      score: 0.4,
      text: 'Oxford cloth has body: it holds the shoulders and stands off the midsection',
    },
  },
  linen: {
    label: 'Linen',
    noun: 'linen',
    kind: 'woven',
    weight: 'light',
    structure: 1,
    cling: 0,
    sheen: 0,
    texture: 1,
    breathability: 1,
    climate: 'hot',
    dress: 2,
    upper: {
      score: 0.3,
      text: 'Linen stands away from the body and breathes, and its slubs add texture up top',
    },
    lower: {
      score: 0.15,
      text: 'Linen trousers hang loose and cool, and the crease keeps a vertical line',
    },
  },
  seersucker: {
    label: 'Seersucker',
    noun: 'seersucker',
    kind: 'woven',
    weight: 'light',
    structure: 1,
    cling: 0,
    sheen: 0,
    texture: 2,
    breathability: 0.95,
    climate: 'hot',
    dress: 2,
    upper: {
      score: 0.35,
      text: 'The pucker of seersucker holds it off the skin and hides softness',
    },
    lower: { score: 0, text: 'Seersucker below keeps it cool, though the texture draws the eye' },
  },
  dobby: {
    label: 'Textured weave',
    noun: 'textured weave',
    kind: 'woven',
    weight: 'mid',
    structure: 1,
    cling: 0,
    sheen: 0,
    texture: 2,
    breathability: 0.6,
    climate: 'any',
    dress: 3,
    upper: {
      score: 0.35,
      text: 'A textured weave adds visual breadth up top and blurs the midsection',
    },
    lower: { score: 0.05, text: 'A subtle weave keeps trousers interesting without bulk' },
  },
  fluid: {
    label: 'Viscose and rayon',
    noun: 'fluid viscose',
    kind: 'woven',
    weight: 'light',
    structure: 0,
    cling: 2,
    sheen: 1,
    texture: 0,
    breathability: 0.7,
    climate: 'hot',
    dress: 3,
    upper: {
      score: -0.3,
      text: 'Fluid viscose drapes onto the body and outlines the midsection: wear it loose',
    },
    lower: { score: 0.1, text: 'Fluid trousers drape in one long line' },
  },
  satin: {
    label: 'Satin',
    noun: 'satin',
    kind: 'woven',
    weight: 'light',
    structure: 0,
    cling: 2,
    sheen: 2,
    texture: 0,
    breathability: 0.35,
    climate: 'any',
    dress: 4,
    upper: {
      score: -0.4,
      text: 'The shine of satin catches every curve: keep it dark, loose and for the evening',
    },
    lower: { score: -0.5, text: 'Shine below the waist widens the hips' },
  },
  flannel: {
    label: 'Flannel',
    noun: 'brushed flannel',
    kind: 'woven',
    weight: 'mid',
    structure: 1,
    cling: 0,
    sheen: 0,
    texture: 1,
    breathability: 0.4,
    climate: 'cold',
    dress: 2,
    upper: { score: 0.25, text: 'Brushed flannel adds bulk up top: broader shoulders, soft edges' },
    lower: { score: 0.1, text: 'Flannel trousers hang soft and warm' },
  },
  twill: {
    label: 'Twill',
    noun: 'twill',
    kind: 'woven',
    weight: 'mid',
    structure: 2,
    cling: 0,
    sheen: 0,
    texture: 0,
    breathability: 0.5,
    climate: 'any',
    dress: 3,
    upper: { score: 0.35, text: 'Twill has the structure to square the shoulders' },
    lower: { score: 0.35, text: 'Chino twill holds a crisp, straight leg' },
  },
  denim: {
    label: 'Denim',
    noun: 'denim',
    kind: 'woven',
    weight: 'heavy',
    structure: 2,
    cling: 0,
    sheen: 0,
    texture: 1,
    breathability: 0.4,
    climate: 'any',
    dress: 2,
    upper: { score: 0.3, text: 'The weight of denim builds the shoulder line' },
    lower: { score: 0.35, text: 'Denim has the body to hang straight and hold the leg line' },
  },
  corduroy: {
    label: 'Corduroy',
    noun: 'corduroy',
    kind: 'woven',
    weight: 'heavy',
    structure: 1,
    cling: 0,
    sheen: 0,
    texture: 2,
    breathability: 0.35,
    climate: 'cold',
    dress: 2,
    upper: { score: 0.3, text: 'The vertical wales of corduroy add texture and an upright line' },
    lower: { score: -0.05, text: 'Cord adds bulk at the thigh, though the wales run vertical' },
  },
  suiting: {
    label: 'Wool suiting',
    noun: 'wool suiting',
    kind: 'woven',
    weight: 'mid',
    structure: 2,
    cling: 0,
    sheen: 0,
    texture: 0,
    breathability: 0.45,
    climate: 'any',
    dress: 4,
    upper: { score: 0.45, text: 'Tailoring cloth holds a sharp shoulder line' },
    lower: {
      score: 0.5,
      text: 'Wool suiting falls in a clean line from hip to hem: the longest-looking leg',
    },
  },
  canvas: {
    label: 'Canvas',
    noun: 'canvas',
    kind: 'woven',
    weight: 'heavy',
    structure: 2,
    cling: 0,
    sheen: 0,
    texture: 1,
    breathability: 0.45,
    climate: 'any',
    dress: 1.5,
    upper: { score: 0.3, text: 'Canvas holds its shape and squares the shoulders' },
    lower: { score: -0.15, text: 'Heavy canvas and cargo pockets add bulk at the thigh' },
  },
  shell: {
    label: 'Nylon shell',
    noun: 'technical shell',
    kind: 'woven',
    weight: 'mid',
    structure: 1,
    cling: 0,
    sheen: 1,
    texture: 0,
    breathability: 0.3,
    climate: 'any',
    dress: 1.5,
    upper: { score: 0.15, text: 'A crisp shell adds volume at the shoulders' },
    lower: { score: -0.2, text: 'Nylon trousers swish and puff out at the thigh' },
  },
  leather: {
    label: 'Leather',
    noun: 'leather',
    kind: 'hide',
    weight: 'heavy',
    structure: 2,
    cling: 0,
    sheen: 1,
    texture: 0,
    breathability: 0.15,
    climate: 'cold',
    dress: 3,
    upper: { score: 0.45, text: 'Leather holds a sharp, broad shoulder line' },
    lower: { score: -0.4, text: 'Leather trousers cling and shine below the waist' },
  },
  suede: {
    label: 'Suede',
    noun: 'suede',
    kind: 'hide',
    weight: 'heavy',
    structure: 1,
    cling: 0,
    sheen: 0,
    texture: 1,
    breathability: 0.2,
    climate: 'cold',
    dress: 3,
    upper: { score: 0.35, text: 'The soft nap of suede adds richness and holds the shoulders' },
    lower: { score: -0.3, text: 'Suede trousers add weight below the waist' },
  },
  jersey: {
    label: 'Jersey',
    noun: 'cotton jersey',
    kind: 'knit',
    weight: 'light',
    structure: 0,
    cling: 1,
    sheen: 0,
    texture: 0,
    breathability: 0.6,
    climate: 'any',
    dress: 2,
    upper: {
      score: -0.1,
      text: 'Plain jersey follows the body, so a heavier tee or an open layer keeps the chest clean',
    },
    lower: { score: -0.3, text: 'Jersey shorts and lounge pants sag and cling' },
  },
  pique: {
    label: 'Piqué',
    noun: 'piqué',
    kind: 'knit',
    weight: 'mid',
    structure: 1,
    cling: 0,
    sheen: 0,
    texture: 1,
    breathability: 0.7,
    climate: 'any',
    dress: 2.5,
    upper: { score: 0.3, text: 'Piqué has body and a fine texture, so it holds the chest line' },
  },
  rib: {
    label: 'Rib knit',
    noun: 'rib knit',
    kind: 'knit',
    weight: 'light',
    structure: 0,
    cling: 2,
    sheen: 0,
    texture: 1,
    breathability: 0.55,
    climate: 'any',
    dress: 2.5,
    upper: { score: -0.3, text: 'Rib knit stretches over the body and outlines the midsection' },
  },
  waffle: {
    label: 'Waffle knit',
    noun: 'waffle knit',
    kind: 'knit',
    weight: 'mid',
    structure: 1,
    cling: 0,
    sheen: 0,
    texture: 2,
    breathability: 0.6,
    climate: 'any',
    dress: 2,
    upper: { score: 0.25, text: 'Waffle texture stands off the body and adds depth to the chest' },
  },
  'fine-knit': {
    label: 'Fine knit',
    noun: 'fine knit',
    kind: 'knit',
    weight: 'mid',
    structure: 1,
    cling: 1,
    sheen: 0,
    texture: 0,
    breathability: 0.5,
    climate: 'any',
    dress: 3,
    upper: {
      score: 0.15,
      text: 'A fine knit skims rather than clings when the fit has ease, and reads polished',
    },
  },
  'heavy-knit': {
    label: 'Chunky knit',
    noun: 'chunky knit',
    kind: 'knit',
    weight: 'heavy',
    structure: 1,
    cling: 0,
    sheen: 0,
    texture: 2,
    breathability: 0.35,
    climate: 'cold',
    dress: 2,
    upper: {
      score: 0.25,
      text: 'A textured knit adds breadth across the chest and hides softness',
    },
  },
  'open-knit': {
    label: 'Open knit',
    noun: 'open knit',
    kind: 'knit',
    weight: 'light',
    structure: 1,
    cling: 0,
    sheen: 0,
    texture: 2,
    breathability: 0.9,
    climate: 'hot',
    dress: 2,
    upper: { score: 0.35, text: 'Open knit stands off the body, breathes and adds texture up top' },
  },
  fleece: {
    label: 'Fleece and terry',
    noun: 'fleece',
    kind: 'knit',
    weight: 'heavy',
    structure: 1,
    cling: 0,
    sheen: 0,
    texture: 0,
    breathability: 0.35,
    climate: 'cold',
    dress: 1,
    upper: {
      score: 0,
      text: 'Fleece adds bulk all over: a boxy sweatshirt squares the shoulders, a baggy one swamps them',
    },
    lower: { score: -0.3, text: 'Fleece joggers bunch at the cuff and shorten the leg' },
  },
  performance: {
    label: 'Dry-fit and mesh',
    noun: 'dry-fit',
    kind: 'knit',
    weight: 'light',
    structure: 0,
    cling: 2,
    sheen: 1,
    texture: 0,
    breathability: 0.8,
    climate: 'any',
    dress: 0,
    upper: { score: -0.4, text: 'Dry-fit is thin and slick: it clings and reads gym' },
    lower: { score: -0.35, text: 'Slick track fabric clings at the thigh and reads gym' },
  },
}

/** Other names for textiles, for the "Fabric" attribute. */
const TEXTILE_ALIASES: Record<string, Textile> = {
  'dry-fit': 'performance',
  'dri-fit': 'performance',
  'dry fit': 'performance',
  'quick-dry': 'performance',
  technical: 'performance',
  piqué: 'pique',
  chino: 'twill',
  chinos: 'twill',
  drill: 'twill',
  terry: 'fleece',
  'french terry': 'fleece',
  sweatshirt: 'fleece',
  viscose: 'fluid',
  rayon: 'fluid',
  crepe: 'fluid',
  cord: 'corduroy',
  ripstop: 'canvas',
  nylon: 'shell',
  wool: 'suiting',
  knit: 'fine-knit',
  'chunky knit': 'heavy-knit',
  crochet: 'open-knit',
  textured: 'dobby',
  jacquard: 'dobby',
}

// ---------------------------------------------------------------------------------------------
// Reading a piece's fabric

export type FabricProfile = {
  textile: Textile
  /** Largest share first; shares are percentages. */
  fibres: FibreShare[]
  blend: Blend
  /** False when the fibres are assumed from the textile rather than read off the label. */
  known: boolean
}

/** The fibre a textile is usually made of, when the label doesn't say. */
const USUAL_FIBRE: Record<Textile, Fibre> = {
  poplin: 'cotton',
  oxford: 'cotton',
  linen: 'linen',
  seersucker: 'cotton',
  dobby: 'cotton',
  fluid: 'viscose',
  satin: 'polyester',
  flannel: 'cotton',
  twill: 'cotton',
  denim: 'cotton',
  corduroy: 'cotton',
  suiting: 'wool',
  canvas: 'cotton',
  shell: 'nylon',
  leather: 'leather',
  suede: 'suede',
  jersey: 'cotton',
  pique: 'cotton',
  rib: 'cotton',
  waffle: 'cotton',
  'fine-knit': 'cotton',
  'heavy-knit': 'cotton',
  'open-knit': 'cotton',
  fleece: 'cotton',
  performance: 'polyester',
}

function normalise(value: string) {
  return value.trim().toLowerCase()
}

function pinnedTextile(item: Item): Textile | undefined {
  for (const [name, value] of Object.entries(item.attributes)) {
    if (normalise(name) !== 'fabric') continue
    const wanted = normalise(value)
    return (
      TEXTILES.find((textile) => textile === wanted) ??
      TEXTILES.find((textile) => normalise(TEXTILE_TRAITS[textile].label) === wanted) ??
      TEXTILE_ALIASES[wanted]
    )
  }
  return undefined
}

/** "59% linen, 41% cotton" → shares, from the notes and product name. */
function labelledFibres(text: string): FibreShare[] {
  const shares = new Map<Fibre, number>()
  for (const match of text.matchAll(/(\d{1,3})\s*%\s*([a-z]+)/g)) {
    const fibre = FIBRE_ALIASES[match[2] ?? '']
    const share = Number(match[1])
    if (fibre && share > 0 && share <= 100) shares.set(fibre, (shares.get(fibre) ?? 0) + share)
  }
  return [...shares].map(([fibre, share]) => ({ fibre, share }))
}

function listedFibres(materials: readonly string[]): FibreShare[] {
  const fibres = [...new Set(materials.flatMap((material) => FIBRE_ALIASES[material] ?? []))]
  return fibres.map((fibre) => ({ fibre, share: Math.round(100 / fibres.length) }))
}

function blendOf(fibres: readonly FibreShare[]): Blend {
  const total = fibres.reduce((sum, entry) => sum + entry.share, 0) || 1
  const share = (fibreClass: FibreClass) =>
    fibres
      .filter((entry) => FIBRE_CLASSES[entry.fibre] === fibreClass)
      .reduce((sum, entry) => sum + entry.share, 0) / total
  if (share('hide') >= 0.5) return 'hide'
  if (share('synthetic') >= 0.7) return 'synthetic'
  if (share('cellulosic') >= 0.5) return 'cellulosic'
  if (share('synthetic') >= 0.1) return 'natural-synthetic'
  if (share('stretch') > 0) return 'stretch'
  const natural = fibres.filter((entry) => {
    const fibreClass = FIBRE_CLASSES[entry.fibre]
    return (fibreClass === 'plant' || fibreClass === 'animal') && entry.share / total >= 0.05
  })
  return natural.length >= 2 ? 'natural-blend' : 'pure'
}

function guessTextile(
  item: Item,
  category: Category | undefined,
  materials: readonly string[],
): Textile | undefined {
  const group = category?.group
  const categoryName = category?.name.toLowerCase() ?? ''
  const text = [item.name, item.productName ?? '', item.notes ?? '', ...item.tags]
    .join(' ')
    .toLowerCase()
  const has = (...words: string[]) => words.some((word) => text.includes(word))
  const made = (...words: string[]) => words.some((word) => materials.includes(word))

  // Shoes are named after their style ("Oxfords", "running shoes"), so read the upper instead.
  if (group === 'footwear') {
    if (made('suede', 'faux suede') || has('suede')) return 'suede'
    if (categoryName === 'sports shoes' || made('mesh') || has('mesh', 'flyknit', 'running'))
      return 'performance'
    if (has('canvas', 'woven')) return 'canvas'
    return 'leather'
  }
  if (group === 'accessories') {
    if (categoryName === 'caps & hats') return has('beanie', 'knit') ? 'heavy-knit' : 'twill'
    if (categoryName === 'bags') return made('leather') ? 'leather' : 'canvas'
    if (categoryName === 'belts') return 'leather'
    return undefined
  }

  if (has('satin', 'sateen', 'silk')) return 'satin'
  if (has('seersucker')) return 'seersucker'
  if (has('corduroy')) return 'corduroy'
  if (has('flannel')) return 'flannel'
  if (has('waffle')) return 'waffle'
  if (has('open-knit', 'open knit', 'crochet', 'pointelle')) return 'open-knit'
  if (
    has('quick-dry', 'dry-fit', 'dri-fit', 'performance fabric', 'thermolite', 'moisture', 'swim')
  )
    return 'performance'
  if (made('leather', 'faux leather') || has('leather effect', 'leather-effect')) return 'leather'
  if (made('suede', 'faux suede')) return 'suede'
  if (made('denim') || categoryName === 'jeans' || has('denim')) return 'denim'
  if (has('oxford')) return 'oxford'
  if (has('poplin')) return 'poplin'
  if (has('piqué', 'pique') || (categoryName === 't-shirts' && has('polo'))) return 'pique'
  if (has('ribbed knit', 'rib knit', 'ribbed 100%', 'ribbed cotton')) return 'rib'
  if (has('viscose', 'rayon', 'modal', 'lyocell', 'tencel', 'crepe')) return 'fluid'
  if (has('fleece', 'terry', 'sweatshirt', 'hoodie')) return 'fleece'
  if (has('ripstop', 'canvas')) return 'canvas'
  if (categoryName === 'blazers' || (group === 'bottoms' && made('wool'))) return 'suiting'
  if (has('twill', 'chino', 'drill')) return 'twill'
  if (made('linen')) return 'linen'
  if (made('knit', 'wool', 'cashmere') || has('knit', 'jumper', 'sweater', 'cardigan')) {
    return categoryName === 'sweaters & knits' && has('textured', 'chunky', 'cable')
      ? 'heavy-knit'
      : 'fine-knit'
  }
  if (categoryName === 'shirts' && has('textured', 'jacquard', 'dobby')) return 'dobby'
  const synthetic =
    made('polyester', 'synthetic', 'nylon') && !made('cotton', 'linen', 'wool', 'hemp')
  if (synthetic) return group === 'outerwear' ? 'shell' : 'performance'
  if (
    (group === 'tops' || group === 'bottoms') &&
    has('training', 'gym', 'running', 'track', 'football', 'sports')
  )
    return 'performance'

  switch (categoryName) {
    case 't-shirts':
    case 'pyjamas':
      return 'jersey'
    case 'polos':
      return 'pique'
    case 'shirts':
    case 'kurtas':
      return 'poplin'
    case 'sweaters & knits':
      return 'fine-knit'
    case 'hoodies & sweatshirts':
      return 'fleece'
    case 'chinos & trousers':
      return 'twill'
    case 'cargos':
      return 'canvas'
    case 'joggers & track pants':
      return 'fleece'
    case 'shorts':
      return has('lounge', 'sleep') ? 'jersey' : 'twill'
    case 'jackets':
      return 'shell'
    case 'overshirts':
      return has('check') ? 'flannel' : 'twill'
    default:
      break
  }
  if (group === 'innerwear' || group === 'tops') return 'jersey'
  if (group === 'bottoms' || group === 'outerwear') return 'twill'
  return undefined
}

const fabrics = new WeakMap<Item, { category: Category | undefined; fabric?: FabricProfile }>()

/** The piece's textile, fibres and blend; undefined for things that aren't cloth (sunglasses). */
export function fabricOf(item: Item, category: Category | undefined): FabricProfile | undefined {
  const cached = fabrics.get(item)
  if (cached && cached.category === category) return cached.fabric
  const fabric = readFabric(item, category)
  fabrics.set(item, { category, fabric })
  return fabric
}

function readFabric(item: Item, category: Category | undefined): FabricProfile | undefined {
  const materials = item.materials.map(normalise)
  const textile = pinnedTextile(item) ?? guessTextile(item, category, materials)
  if (!textile) return undefined
  const labelled = labelledFibres(`${item.notes ?? ''} ${item.productName ?? ''}`.toLowerCase())
  const listed = labelled.length > 0 ? labelled : listedFibres(materials)
  const known = listed.length > 0
  const fibres = (known ? listed : [{ fibre: USUAL_FIBRE[textile], share: 100 }]).sort(
    (a, b) => b.share - a.share,
  )
  return { textile, fibres, blend: blendOf(fibres), known }
}

/** "pure cotton", "linen-cotton blend", "cotton with stretch", "faux leather". */
export function blendName(fabric: FabricProfile): string {
  const [first, second] = fabric.fibres.filter((entry) => entry.fibre !== 'elastane')
  const main = first ? first.fibre : USUAL_FIBRE[fabric.textile]
  switch (fabric.blend) {
    case 'pure':
      return `pure ${main}`
    case 'natural-blend':
    case 'natural-synthetic':
      return second ? `${main}-${second.fibre} blend` : main
    case 'stretch':
      return `${main} with stretch`
    case 'cellulosic':
      return main
    case 'synthetic':
      if (fabric.textile === 'leather') return 'faux leather'
      if (fabric.textile === 'suede') return 'faux suede'
      return main === 'synthetic' ? 'synthetic' : `synthetic (${main})`
    case 'hide':
      return main === 'suede' ? 'suede' : 'leather'
  }
}

/** "Oxford cloth · pure cotton"; fibres that are only assumed read "likely cotton". */
export function describeFabric(fabric: FabricProfile): string {
  const label = TEXTILE_TRAITS[fabric.textile].label
  const blend = blendName(fabric)
  if (normalise(blend) === normalise(label)) return label
  return `${label} · ${fabric.known ? blend : `likely ${blend.replace(/^pure /, '')}`}`
}

// ---------------------------------------------------------------------------------------------
// The pairing map

export type FabricTier = 'classic' | 'good' | 'fine' | 'clash' | 'avoid'

export const FABRIC_TIER_SCORES: Record<FabricTier, number> = {
  classic: 0.3,
  good: 0.15,
  fine: 0,
  clash: -0.4,
  avoid: -0.8,
}

export type FabricMatch = { tier: FabricTier; score: number; text: string }

type PairRule = readonly [
  upper: readonly Textile[],
  lower: readonly Textile[],
  tier: FabricTier,
  text: string,
]

const SUMMER_CLOTH: readonly Textile[] = ['linen', 'seersucker', 'open-knit', 'fluid']
const SHIRTING: readonly Textile[] = [
  'poplin',
  'oxford',
  'dobby',
  'fluid',
  'satin',
  'linen',
  'seersucker',
  'pique',
  'fine-knit',
  'open-knit',
]
const SPORT_BOTTOMS: readonly Textile[] = ['performance', 'fleece']

/**
 * Top against bottoms, as a stylist would pair them for the owner. The first matching rule
 * wins, so specific pairings come before general ones. Pairs that aren't listed are judged on
 * dress code, climate and shine (see `harmony`).
 */
// prettier-ignore
const UPPER_LOWER: readonly PairRule[] = [
  // Shirting
  [['oxford'], ['twill'], 'classic', 'Oxford cloth and chino twill: the smart-casual classic'],
  [['oxford'], ['denim'], 'classic', 'An Oxford over denim: crisp on top, rugged below'],
  [['oxford'], ['corduroy'], 'classic', 'Oxford cloth and corduroy: textured and collegiate'],
  [['oxford'], ['suiting'], 'good', 'An Oxford with wool trousers: relaxed tailoring'],
  [['oxford'], ['linen'], 'good', 'An Oxford over linen: structure on top, ease below'],
  [['oxford'], ['canvas'], 'good', 'An Oxford with cargos: preppy meets utility'],
  [['poplin'], ['twill'], 'classic', 'Poplin and chino twill: crisp and clean'],
  [['poplin'], ['suiting'], 'classic', 'A crisp poplin shirt with wool trousers: sharp for the evening'],
  [['poplin'], ['denim'], 'good', 'A crisp shirt smartens denim'],
  [['poplin'], ['linen'], 'good', 'Cotton poplin over linen: crisp on top, airy below'],
  [['dobby'], ['suiting'], 'classic', 'A textured shirt over smooth wool trousers: depth on top, a clean line below'],
  [['dobby'], ['twill'], 'classic', 'A textured weave over smooth chino twill keeps the eye up top'],
  [['dobby'], ['denim'], 'good', 'A textured shirt with denim: easy evening texture'],
  [['dobby'], ['linen'], 'good', 'A textured shirt with linen: a relaxed resort evening'],
  [['fluid'], ['suiting'], 'classic', 'A fluid shirt over wool trousers: the evening drape'],
  [['fluid'], ['twill'], 'good', 'A fluid shirt with chino twill: soft over crisp'],
  [['fluid'], ['denim'], 'good', 'A fluid shirt against denim: soft over sturdy'],
  [['fluid'], ['linen'], 'good', 'Viscose and linen: a breezy resort pairing'],
  [['satin'], ['satin', 'leather'], 'avoid', 'Shine on shine: one glossy piece is enough'],
  [['satin'], ['suiting'], 'classic', 'Satin over matte wool keeps the shine up top, where it belongs'],
  [['satin'], ['denim'], 'good', 'Satin with dark denim: shine against matte for a party'],
  [['satin'], ['twill'], 'good', 'Satin over matte chino twill: a dressed-up evening'],
  [['satin'], ['linen'], 'clash', 'Satin and linen: evening sheen against a daytime cloth'],
  [['satin'], ['performance', 'fleece', 'jersey'], 'avoid', 'Satin with sportswear'],
  // Resort cloth
  [['linen'], ['linen'], 'classic', 'Linen on linen: the easy resort uniform'],
  [['linen'], ['twill'], 'classic', 'A linen top over chino twill: relaxed but put together'],
  [['linen'], ['denim'], 'good', 'Linen over denim: airy on top, sturdy below'],
  [['linen'], ['seersucker'], 'good', 'Linen and seersucker: two summer cloths'],
  [['linen'], ['suiting'], 'fine', 'Linen with wool trousers works only in a light tropical wool'],
  [['seersucker'], ['linen'], 'classic', 'Seersucker and linen: two breathable summer cloths'],
  [['seersucker'], ['twill'], 'good', 'Seersucker with chino twill: preppy summer'],
  [['seersucker'], ['denim'], 'good', 'The pucker of seersucker lifts plain denim'],
  [['seersucker'], ['suiting'], 'clash', 'Seersucker is too casual for wool trousers'],
  [['open-knit'], ['linen'], 'classic', 'Open knit with linen: the resort pairing'],
  [['open-knit'], ['twill', 'denim'], 'good', 'Open knit over a smooth bottom-weight keeps the texture where it flatters'],
  [['open-knit'], ['suiting'], 'good', 'An open knit with wool trousers: a relaxed evening'],
  [['open-knit'], ['seersucker'], 'good', 'Open knit and seersucker: airy summer textures'],
  [SUMMER_CLOTH, ['corduroy', 'flannel'], 'clash', 'A summer cloth on top and a winter one below'],
  [SUMMER_CLOTH, ['fleece'], 'clash', 'Summer cloth over fleece: two different climates'],
  // Workwear and cold-weather cloth
  [['flannel'], ['denim'], 'classic', 'Flannel and denim: the workwear classic'],
  [['flannel'], ['corduroy', 'twill', 'canvas'], 'good', 'Brushed flannel with a sturdy bottom-weight: cosy and rugged'],
  [['flannel'], ['linen', 'seersucker'], 'clash', 'Flannel and linen: winter on top, summer below'],
  [['denim'], ['twill'], 'classic', 'A denim shirt with chinos: the easy weekend pairing'],
  [['denim'], ['linen'], 'good', 'A denim shirt with linen: sturdy on top, airy below'],
  [['denim'], ['canvas', 'corduroy'], 'good', 'Denim with a rugged bottom-weight: proper workwear'],
  [['corduroy'], ['denim'], 'classic', 'Corduroy over denim: texture on top, smooth below'],
  [['corduroy'], ['twill'], 'good', 'Corduroy over chinos: autumn texture'],
  [['twill', 'canvas'], ['denim'], 'good', 'A twill shirt with denim: workwear done right'],
  [['twill'], ['twill'], 'fine', 'Twill on twill needs two clearly different tones'],
  [['heavy-knit'], ['denim'], 'classic', 'A chunky knit with denim: the cool-weather staple'],
  [['heavy-knit'], ['corduroy'], 'classic', 'A chunky knit with corduroy: texture for cold days'],
  [['heavy-knit'], ['twill', 'suiting', 'flannel'], 'good', 'A chunky knit over smooth trousers: texture up top, a clean line below'],
  [['heavy-knit'], ['linen', 'seersucker'], 'clash', 'A chunky knit with linen: winter on top, summer below'],
  // Knits
  [['fine-knit'], ['suiting'], 'classic', 'A fine knit over wool trousers: the date-night classic'],
  [['fine-knit'], ['twill'], 'classic', 'A fine knit with chinos: soft and polished'],
  [['fine-knit'], ['denim'], 'good', 'A fine knit with denim: polished off-duty'],
  [['fine-knit'], ['linen'], 'good', 'A fine knit with linen: resort evenings'],
  [['fine-knit'], ['corduroy', 'flannel'], 'good', 'A fine knit with soft winter trousers: autumn polish'],
  [['pique'], ['twill'], 'classic', 'A piqué polo with chino twill: smart casual done right'],
  [['pique'], ['denim'], 'good', 'A piqué polo with denim: neat and easy'],
  [['pique'], ['linen'], 'good', 'A polo with linen: resort smart'],
  [['pique'], ['suiting'], 'good', 'A polo with wool trousers: relaxed evening tailoring'],
  [['rib'], ['suiting'], 'good', 'Rib knit with wool trousers: sleek for the evening'],
  [['rib'], ['denim', 'twill'], 'good', 'A rib knit with a sturdy bottom-weight: lean and easy'],
  [['waffle'], ['denim'], 'classic', 'Waffle texture against smooth denim puts the depth up top'],
  [['waffle'], ['twill', 'canvas', 'corduroy'], 'good', 'Waffle knit with a sturdy bottom-weight: textured and easy'],
  [['waffle'], ['fleece'], 'fine', 'Waffle and fleece: weekend lounge comfort'],
  [['jersey'], ['denim'], 'classic', 'A cotton tee and denim: the original casual uniform'],
  [['jersey'], ['twill'], 'good', 'A tee with chinos: relaxed and clean'],
  [['jersey'], ['linen'], 'good', 'A tee with linen: easy resort comfort'],
  [['jersey'], ['canvas'], 'good', 'A tee with cargos: easy streetwear'],
  [['jersey'], ['corduroy'], 'good', 'A tee with corduroy: relaxed texture'],
  [['jersey'], ['fleece'], 'fine', 'A tee with joggers: off-duty comfort, best kept for errands'],
  [['jersey'], ['performance'], 'fine', 'A tee with track pants: athleisure, best kept for errands'],
  [['jersey'], ['suiting'], 'fine', 'A plain tee with wool trousers is deliberately dressed down: a sharp layer finishes it'],
  [['jersey'], ['jersey'], 'fine', 'Jersey on jersey: lounge comfort'],
  // Sweats and sportswear
  [['fleece'], ['denim'], 'classic', 'A sweatshirt with denim: the street staple'],
  [['fleece'], ['canvas'], 'classic', 'A hoodie with cargos: streetwear'],
  [['fleece'], ['fleece'], 'good', 'A matching sweat set: comfort first'],
  [['fleece'], ['performance'], 'fine', 'Fleece and track pants: gym to errands'],
  [['fleece'], ['twill'], 'fine', 'A sweatshirt with chinos: dressed-down smart'],
  [['fleece'], ['suiting'], 'clash', 'A hoodie with wool trousers: two dress codes'],
  [['fleece'], ['linen', 'seersucker'], 'clash', 'Fleece over linen: two different climates'],
  [['performance'], ['performance'], 'good', 'Matching technical fabrics: built for training'],
  [['performance'], ['fleece', 'jersey'], 'fine', 'Gym top, lounge bottoms: fine for errands'],
  [['performance'], ['canvas'], 'fine', 'A tech tee with cargos: utility streetwear'],
  [['performance'], ['suiting'], 'avoid', 'Dry-fit with wool trousers: the gym against tailoring'],
  [['performance'], ['denim', 'twill', 'linen', 'corduroy'], 'clash', 'Gym fabric against everyday cloth'],
  [SHIRTING, SPORT_BOTTOMS, 'clash', 'Shirting with track fabric: two different dress codes'],
]

/**
 * A layer (jacket, overshirt, or a shirt worn open) over the top. The layer carries the
 * structure, so it should be crisper or heavier than what's under it.
 */
// prettier-ignore
const LAYER_UNDER: readonly PairRule[] = [
  [['leather'], ['jersey', 'fine-knit', 'rib', 'pique'], 'classic', 'Leather over soft jersey or knit: the evening classic'],
  [['leather'], ['oxford', 'poplin', 'dobby', 'fluid'], 'good', 'Leather over a shirt: tough against crisp'],
  [['leather'], ['satin'], 'avoid', 'Leather over satin: too much shine'],
  [['leather'], ['fleece', 'heavy-knit'], 'good', 'Leather over a sweatshirt or chunky knit: street warmth'],
  [['suede'], ['jersey', 'fine-knit', 'oxford', 'pique', 'open-knit'], 'classic', 'Suede over a soft knit or crisp shirt: rich, relaxed texture'],
  [['twill', 'canvas'], ['jersey', 'waffle', 'rib', 'pique'], 'classic', 'An overshirt over a tee: the easy structured layer'],
  [['twill', 'canvas'], ['oxford', 'poplin', 'fine-knit', 'heavy-knit'], 'good', 'An overshirt over a shirt or knit: layered texture'],
  [['twill', 'canvas'], ['fleece'], 'good', 'An overshirt over a hoodie: street layering'],
  [['denim'], ['jersey', 'fleece', 'waffle', 'oxford', 'heavy-knit', 'fine-knit'], 'classic', 'A denim jacket over a soft top: the timeless layer'],
  [['shell'], ['jersey', 'fleece', 'waffle', 'rib', 'pique'], 'classic', 'A light jacket over a soft knit: the street classic'],
  [['shell'], ['oxford', 'poplin', 'fine-knit', 'heavy-knit'], 'good', 'A light jacket over a shirt or knit: smart street'],
  [['suiting'], ['oxford', 'poplin', 'fine-knit', 'dobby'], 'classic', 'A blazer over a shirt or fine knit: tailoring kept relaxed'],
  [['suiting'], ['jersey', 'rib', 'pique', 'open-knit', 'linen'], 'good', 'A blazer over a tee or polo: smart and relaxed'],
  [['suiting'], ['fleece', 'performance'], 'clash', 'Tailoring over sportswear'],
  [['flannel', 'corduroy'], ['jersey', 'waffle', 'rib', 'fleece'], 'classic', 'A flannel or cord overshirt over a tee: cosy texture'],
  [['heavy-knit', 'fine-knit'], ['oxford', 'poplin', 'jersey'], 'good', 'A cardigan over a shirt or tee: soft layering'],
  [['fleece'], ['jersey', 'performance', 'rib'], 'good', 'A zip hoodie over a tee: off-duty layering'],
  [['linen'], ['jersey', 'rib', 'pique', 'waffle'], 'classic', 'An open linen shirt over a tee: the resort layer'],
  [['seersucker'], ['jersey', 'rib'], 'classic', 'An open seersucker shirt over a tee: easy summer layering'],
  [['oxford', 'poplin', 'dobby', 'fluid', 'flannel', 'denim', 'corduroy'], ['jersey', 'rib', 'waffle'], 'good', 'An open shirt over a tee frames the chest'],
  [['satin'], ['jersey', 'rib'], 'good', 'An open satin shirt over a tee keeps the evening shine light'],
  [['linen', 'seersucker', 'poplin', 'fluid', 'satin', 'jersey', 'rib', 'open-knit'], ['fleece', 'heavy-knit', 'leather', 'suede'], 'avoid', 'A light layer over a heavier top collapses'],
  [['leather', 'suede', 'twill', 'canvas', 'denim', 'suiting', 'flannel', 'corduroy', 'linen', 'seersucker', 'poplin', 'oxford', 'dobby', 'fluid', 'satin'], ['performance'], 'clash', 'Gym fabric under a proper layer'],
]

function ruleMap(rules: readonly PairRule[]) {
  const map = new Map<string, PairRule>()
  for (const rule of rules) {
    const [uppers, lowers] = rule
    for (const upper of uppers) {
      for (const lower of lowers) {
        const key = `${upper}|${lower}`
        if (!map.has(key)) map.set(key, rule)
      }
    }
  }
  return map
}

const UPPER_LOWER_MAP = ruleMap(UPPER_LOWER)
const LAYER_UNDER_MAP = ruleMap(LAYER_UNDER)

const match = (tier: FabricTier, text: string): FabricMatch => ({
  tier,
  score: FABRIC_TIER_SCORES[tier],
  text,
})

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

const WEIGHT_RANK: Record<FabricWeight, number> = { light: 0, mid: 1, heavy: 2 }

/** Two cloths the map doesn't list: judged on dress code, climate and shine. */
function harmony(upper: TextileTraits, lower: TextileTraits): FabricMatch {
  if (Math.abs(upper.dress - lower.dress) >= 2)
    return match('clash', `${capital(upper.noun)} and ${lower.noun} follow different dress codes`)
  if (
    (upper.climate === 'hot' && lower.climate === 'cold') ||
    (upper.climate === 'cold' && lower.climate === 'hot')
  )
    return match('clash', `${capital(upper.noun)} and ${lower.noun} belong to different seasons`)
  if (upper.sheen + lower.sheen >= 3)
    return match('clash', `${capital(upper.noun)} and ${lower.noun} both shine`)
  return match('fine', `${capital(upper.noun)} and ${lower.noun} sit easily together`)
}

/** A piece the map can judge: its fabric and the lightness of its main colour. */
export type FabricPiece = { fabric?: FabricProfile; value: number }

/** How the cloth of a top (or an outer layer) goes with the cloth of the bottoms. */
export function fabricPairing(upper: FabricPiece, lower: FabricPiece): FabricMatch | undefined {
  const top = upper.fabric?.textile
  const bottom = lower.fabric?.textile
  if (!top || !bottom) return undefined
  if (top === 'denim' && bottom === 'denim') {
    return Math.abs(upper.value - lower.value) >= 0.3
      ? match('good', 'Denim on denim in clearly different washes')
      : match('clash', 'Denim on denim in near-matching washes reads like a uniform')
  }
  const rule = UPPER_LOWER_MAP.get(`${top}|${bottom}`)
  if (rule) return match(rule[2], rule[3])
  return harmony(TEXTILE_TRAITS[top], TEXTILE_TRAITS[bottom])
}

/** How the cloth of a layer goes over the cloth of the top under it. */
export function layerPairing(layer: FabricPiece, under: FabricPiece): FabricMatch | undefined {
  const outer = layer.fabric?.textile
  const inner = under.fabric?.textile
  if (!outer || !inner) return undefined
  if (outer === 'denim' && inner === 'denim') {
    return Math.abs(layer.value - under.value) >= 0.3
      ? match('good', 'A denim layer over a clearly different wash')
      : match('clash', 'Denim over near-matching denim reads like a uniform')
  }
  const rule = LAYER_UNDER_MAP.get(`${outer}|${inner}`)
  if (rule) return match(rule[2], rule[3])
  const over = TEXTILE_TRAITS[outer]
  const below = TEXTILE_TRAITS[inner]
  if (
    (over.climate === 'cold' && below.climate === 'hot') ||
    (over.climate === 'hot' && below.climate === 'cold')
  )
    return match(
      'fine',
      `${capital(over.noun)} over ${below.noun} mixes seasons: fine for a cool evening`,
    )
  const firmer =
    over.structure + WEIGHT_RANK[over.weight] - (below.structure + WEIGHT_RANK[below.weight])
  if (firmer >= 1)
    return match(
      'good',
      `${capital(over.noun)} over ${below.noun}: the layer carries the structure`,
    )
  if (firmer <= -2)
    return match('clash', `${capital(over.noun)} is too soft to sit over ${below.noun}`)
  return harmony(over, below)
}

/** The body effect of a piece's cloth, worn on top or below. */
export function bodyEffect(
  fabric: FabricProfile | undefined,
  where: 'upper' | 'lower',
): BodyEffect | undefined {
  if (!fabric) return undefined
  const traits = TEXTILE_TRAITS[fabric.textile]
  const effect = where === 'upper' ? traits.upper : traits.lower
  if (!effect) return undefined
  // Stretch in a knit top makes it hug the chest and waist; elsewhere it's just comfort.
  if (where === 'lower' && fabric.blend === 'stretch' && fabric.textile === 'denim')
    return { score: 0.2, text: 'Stretch denim keeps a straight line and moves with you' }
  if (where === 'upper' && fabric.blend === 'stretch' && traits.kind === 'knit')
    return {
      score: effect.score - 0.15,
      text: `${capital(traits.noun)} with stretch hugs the chest and waist`,
    }
  return effect
}

export type FabricPartners = { classic: Textile[]; good: Textile[]; avoid: Textile[] }

/**
 * The textiles that go with one textile, by tier, read straight off the map. `role` is how the
 * piece is worn: a top looks for bottoms, bottoms for tops, a layer for what goes under it.
 */
export function fabricPartners(textile: Textile, role: 'top' | 'bottom' | 'layer'): FabricPartners {
  const partners: FabricPartners = { classic: [], good: [], avoid: [] }
  const map = role === 'layer' ? LAYER_UNDER_MAP : UPPER_LOWER_MAP
  for (const other of TEXTILES) {
    const key = role === 'bottom' ? `${other}|${textile}` : `${textile}|${other}`
    const rule = map.get(key)
    if (!rule) continue
    const tier = rule[2]
    if (tier === 'classic') partners.classic.push(other)
    else if (tier === 'good') partners.good.push(other)
    else if (tier === 'clash' || tier === 'avoid') partners.avoid.push(other)
  }
  return partners
}
