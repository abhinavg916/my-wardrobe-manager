/**
 * Reading a piece's fabric. Nothing is stored: the textile and fibres are read off the materials,
 * product name, notes, tags and category (the curation guide keeps notes like "100% cotton
 * Oxford" and "59% linen, 41% cotton"). When a guess is wrong, a "Fabric" attribute naming a
 * textile ("Oxford", "fine-knit", "Dry-fit") pins it.
 */
import { sumBy } from 'es-toolkit'
import type { Category, Item } from '../model/schema.ts'
import type { Blend, Fibre, FibreClass, FibreShare, Textile } from './taxonomy.ts'
import {
  FIBRE_ALIASES,
  FIBRE_CLASSES,
  TEXTILE_ALIASES,
  TEXTILE_TRAITS,
  TEXTILES,
} from './taxonomy.ts'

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
  const total = sumBy(fibres, (entry) => entry.share) || 1
  const share = (fibreClass: FibreClass) =>
    sumBy(
      fibres.filter((entry) => FIBRE_CLASSES[entry.fibre] === fibreClass),
      (entry) => entry.share,
    ) / total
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

/** The fibre a textile is usually made of: what a cloth nobody owns yet is described by. */
export const usualFibre = (textile: Textile): Fibre => USUAL_FIBRE[textile]

/** A blend in the fewest words: "cotton" rather than "pure cotton", "polyester" rather than
 * "synthetic (polyester)". */
const plainBlend = (fabric: FabricProfile) =>
  blendName(fabric)
    .replace(/^pure /, '')
    .replace(/^synthetic \((.+)\)$/, '$1')

/**
 * What a set of pieces in one cloth are made of, most pieces first, at most three: "cotton",
 * "leather 15, faux leather 3". Counts show only when the pieces differ. A fibre that was only
 * ever assumed (no piece's label names it) reads "likely cotton", as describeFabric does.
 */
export function fibreSummary(fabrics: readonly FabricProfile[]): string {
  const groups = new Map<string, { count: number; known: boolean }>()
  for (const fabric of fabrics) {
    const name = plainBlend(fabric)
    const group = groups.get(name) ?? { count: 0, known: false }
    group.count += 1
    group.known ||= fabric.known
    groups.set(name, group)
  }
  const sorted = [...groups].sort((a, b) => b[1].count - a[1].count).slice(0, 3)
  return sorted
    .map(([name, { count, known }]) => {
      const label = known ? name : `likely ${name}`
      return sorted.length > 1 ? `${label} ${count}` : label
    })
    .join(', ')
}
