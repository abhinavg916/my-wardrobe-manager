/**
 * The colour-combination score: how well one palette works for the owner, out of 10, so palettes
 * that all pass the hard rules can still be told apart (and sorted) once a filter shows many.
 *
 * The first four parameters grade the stylist's own colour and proportion rules
 * (stylist/scoring.ts) by degree instead of pass or fail: how far the top sits above the bottoms,
 * how close the shoes are to the trousers, how strongly the layer frames the top, and how the
 * colours get on. Occasion fit judges the palette against where it's worn (deep for evenings,
 * light in the resort sun, a bright top on the road), the build and climate parameters read the
 * cloth off each piece's name through the fabric map (body effect and breathability), and the
 * last asks how much of it the owner can wear today: the same kind of piece (a kurta for a kurta,
 * loafers for loafers) in that colour owned counts fully, one on the wishlist half. Lightness is
 * the stylist's (CIE L*, 0..1).
 *
 * What the palettes don't have to pass is graded here instead: a tonal or all-black base scores
 * less lift than a lighter top, a layer lighter than the top no column, white sneakers under
 * mid-tone jeans a shorter leg line. A palette without a layer is judged without a column. Winter
 * wants warm cloth rather than breathable cloth, and the monsoon marks suede down.
 */
import { maxBy, meanBy, minBy, sumBy } from 'es-toolkit'
import type { Textile } from '../fabrics/taxonomy.ts'
import { TEXTILE_TRAITS } from '../fabrics/taxonomy.ts'
import type { Category, CategoryGroup, ColorFamily, Item, Weather } from '../model/schema.ts'
import { isAccent } from '../stylist/context.ts'
import { lightness } from '../stylist/garment.ts'
import type { ColourPalette, PaletteColour, PaletteSlot } from '../wardrobe/colour-palettes.ts'
import { paletteEntries } from '../wardrobe/colour-palettes.ts'
import type { Score, ScorePart } from './score.ts'
import { clamp01, combine } from './score.ts'

export type PaletteCloset = { items: readonly Item[]; categories: readonly Category[] }

const SLOT_GROUPS: Record<PaletteSlot, CategoryGroup> = {
  outerwear: 'outerwear',
  upper: 'tops',
  lower: 'bottoms',
  footwear: 'footwear',
}

const WARM: ReadonlySet<ColorFamily> = new Set([
  'brown',
  'beige',
  'cream',
  'olive',
  'red',
  'orange',
  'yellow',
  'pink',
])

const valueOf = (colour: PaletteColour) => lightness(colour.hex) ?? 0.5
const piece = (colour: PaletteColour) =>
  colour.name.replace(/, open$/, '').replace(/^./, (first) => first.toLowerCase())
const round = (value: number) => Math.round(value * 100) / 100

/** Piece-name words to the cloth they're usually made of, first match wins. */
const TEXTILE_WORDS: readonly [readonly string[], Textile][] = [
  [['seersucker'], 'seersucker'],
  [['oxford'], 'oxford'],
  [['poplin'], 'poplin'],
  [['piqué', 'pique'], 'pique'],
  [['open-knit', 'open knit'], 'open-knit'],
  [['cable-knit', 'cable knit'], 'heavy-knit'],
  [['linen'], 'linen'],
  [['silk', 'viscose'], 'fluid'],
  [['velvet'], 'corduroy'],
  [['leather jacket'], 'leather'],
  [['suede'], 'suede'],
  [['suit', 'blazer', 'nehru', 'bandhgala', 'wool', 'flannel trousers', 'coat'], 'suiting'],
  [['denim', 'jeans'], 'denim'],
  [
    [
      'training',
      'running',
      'track jacket',
      'windbreaker',
      'windcheater',
      'quick-dry',
      'trek pants',
    ],
    'performance',
  ],
  [['rain jacket', 'packable', 'swim shorts', 'bomber'], 'shell'],
  [['hoodie', 'joggers', 'fleece'], 'fleece'],
  [['knit', 'cardigan', 'merino', 'turtleneck', 'rollneck', 'sweater'], 'fine-knit'],
  [['tee', 'henley'], 'jersey'],
  [['overshirt', 'chinos', 'trousers', 'shorts', 'jacket'], 'twill'],
  [['shirt', 'kurta', 'pyjama'], 'poplin'],
]

/** The cloth a palette piece names ("White linen shirt"), read like the stylist reads items. */
export function textileOf(colour: PaletteColour): Textile | undefined {
  const name = colour.name.toLowerCase()
  return TEXTILE_WORDS.find(([words]) => words.some((word) => name.includes(word)))?.[1]
}

type Values = { outerwear?: number; upper: number; lower: number; footwear: number }

function shoulderLift(values: Values, palette: ColourPalette) {
  const gap = values.upper - values.lower
  const { upper, lower, outerwear } = palette.colours
  const lift = `A lighter ${piece(upper)} over the ${piece(lower)} lifts the eye to the shoulders`
  const bridged = outerwear !== undefined && (values.outerwear ?? 1) <= values.upper - 0.25
  if (gap <= -0.1)
    return { value: 0.35, note: `A darker ${piece(upper)} pulls the eye down to the hips` }
  if (gap < 0.1) {
    const lighter = outerwear !== undefined && (values.outerwear ?? 0) >= values.upper + 0.25
    return lighter
      ? {
          value: 0.7,
          note: `One tone top to bottom; the lighter ${piece(outerwear)} brings light to the shoulders`,
        }
      : { value: 0.6, note: 'One tone top to bottom: a long, unbroken line, though little lift' }
  }
  if (gap < 0.2) return { value: 0.65 + (gap - 0.1) * 2, note: 'A small step up to the shoulders' }
  if (gap < 0.3) return { value: 0.85 + (gap - 0.2) * 1.5, note: lift }
  if (gap <= 0.45) return { value: 1, note: lift }
  if (gap < 0.55) return { value: 1 - (gap - 0.45) * 1.2, note: lift }
  return bridged && outerwear
    ? { value: 0.8, note: `The ${piece(outerwear)} bridges the light–dark break` }
    : { value: 0.4, note: 'A hard light–dark break at the waist' }
}

function legLine(values: Values, palette: ColourPalette) {
  const gap = Math.abs(values.lower - values.footwear)
  const { lower, footwear } = palette.colours
  if (gap <= 0.25)
    return {
      value: clamp01(1 - Math.max(0, gap - 0.03) * 2.2),
      note:
        gap <= 0.12
          ? `The ${piece(lower)} and ${piece(footwear)} in one tone make one long leg line`
          : `The ${piece(footwear)} sit close to the ${piece(lower)}, so the leg reads long`,
    }
  return {
    value: clamp01(0.5 - (gap - 0.25) * 0.6),
    note: `The ${piece(footwear)} stand out from the ${piece(lower)}: fine, though the leg reads a little shorter`,
  }
}

function column(values: Values, palette: ColourPalette): Pick<ScorePart, 'value' | 'note'> {
  const { outerwear, upper } = palette.colours
  if (!outerwear || values.outerwear === undefined) return {}
  const gap = values.upper - values.outerwear
  if (gap >= 0.25)
    return {
      value: clamp01(0.7 + ((gap - 0.25) / 0.3) * 0.3),
      note: `The darker ${piece(outerwear)} frames the ${piece(upper)} in a slimming column`,
    }
  if (gap <= -0.25)
    return {
      value: 0.6,
      note: `The lighter ${piece(outerwear)} over the ${piece(upper)} widens the shoulders rather than framing a column`,
    }
  return { value: 0.4, note: `The ${piece(outerwear)} is close to the top, so no column` }
}

function harmony(palette: ColourPalette) {
  const colours = paletteEntries(palette)
  const accents = colours.filter(({ slot, colour }) => isAccent(colour.family, SLOT_GROUPS[slot]))
  const families = [...new Set(accents.map(({ colour }) => colour.family))]
  const toned = colours.filter(({ colour }) => !['black', 'grey', 'white'].includes(colour.family))
  const warm = toned.length >= 2 && toned.every(({ colour }) => WARM.has(colour.family))
  const bonus = warm ? 0.1 : 0
  const warmNote = warm ? ', in a warm, earthy palette' : ''
  if (families.length === 0)
    return { value: 0.85 + bonus, note: `All neutrals, so everything goes together${warmNote}` }
  if (families.length === 1 && accents.length === 1)
    return { value: 1, note: `One accent (${piece(accents[0]!.colour)}) on neutrals${warmNote}` }
  if (families.length === 1) return { value: 0.65, note: `A tonal ${families[0]} look` }
  return { value: 0.3, note: `${families.join(', ')} compete for attention` }
}

function occasionFit(palette: ColourPalette, values: Values) {
  const entries = paletteEntries(palette)
  const mean = sumBy(entries, ({ colour }) => valueOf(colour)) / Math.max(1, entries.length)
  const accent = entries.some(({ slot, colour }) => isAccent(colour.family, SLOT_GROUPS[slot]))
  const suede = entries.some(({ colour }) => /suede/i.test(colour.name))
  switch (palette.occasion) {
    case 'Evening':
    case 'Party':
    case 'Date night':
      if (mean <= 0.3) return { value: 1, note: 'A deep, dark palette for the evening' }
      if (mean <= 0.45) return { value: 0.85, note: 'Dark enough for the evening' }
      if (mean <= 0.6) return { value: 0.65, note: 'On the light side for the evening' }
      return { value: 0.45, note: 'Very light for a night out' }
    case 'Semi-formal':
      return mean <= 0.45
        ? { value: 1, note: 'Deep, polished colours for an event' }
        : { value: 0.85, note: 'Light colours suit a daytime event' }
    case 'Office':
    case 'Conference':
    case 'Interview':
      return accent
        ? { value: 0.85, note: 'One accent keeps it approachable for work' }
        : { value: 1, note: 'Quiet, polished colours for work' }
    case 'Wedding':
    case 'Engagement':
    case 'Festive':
      return accent
        ? { value: 1, note: 'A festive colour for the celebration' }
        : { value: 0.8, note: 'Quiet for a celebration' }
    case 'Resort':
    case 'Beach':
      if (mean >= 0.6) return { value: 1, note: 'Light colours stay cool in the sun' }
      if (mean >= 0.45) return { value: 0.8, note: 'Mid tones for the sun' }
      return { value: 0.55, note: 'Dark colours soak up the heat' }
    case 'Travel':
      return values.lower <= 0.7
        ? { value: 1, note: 'Mid and dark tones hide a day of travel' }
        : { value: 0.75, note: 'Light trousers show every mark on a travel day' }
    case 'Monsoon':
      if (suede) return { value: 0.3, note: 'Suede spots and stains in the rain' }
      return values.lower <= 0.35
        ? { value: 1, note: 'Dark below hides splashes and mud' }
        : { value: 0.6, note: 'Light bottoms show every splash' }
    case 'Winter':
      return mean <= 0.6
        ? { value: 1, note: 'Deep, warm tones for winter' }
        : { value: 0.8, note: 'Light for winter, though it brightens a grey day' }
    case 'Gym':
      return values.lower <= 0.45
        ? { value: 1, note: 'Dark below hides sweat and chalk' }
        : { value: 0.8, note: 'Light bottoms show sweat' }
    case 'Running':
      return accent && values.upper >= 0.45
        ? { value: 1, note: 'A bright top keeps him visible on the road' }
        : { value: 0.6, note: 'Hard to spot on the road' }
    case 'Trek':
      return values.lower <= 0.35
        ? { value: 1, note: 'Dark below hides trail dirt' }
        : { value: 0.7, note: 'Light bottoms show trail dirt' }
    default:
      return mean >= 0.4 && mean <= 0.8
        ? { value: 1, note: 'Easy everyday tones' }
        : { value: 0.85, note: mean < 0.4 ? 'Dark for the daytime' : 'Very light for every day' }
  }
}

const SHARES: Record<'outerwear' | 'upper' | 'lower', number> = {
  outerwear: 0.25,
  upper: 0.4,
  lower: 0.35,
}

function buildAndClimate(palette: ColourPalette, warmth: boolean) {
  const worn = paletteEntries(palette).flatMap(({ slot, colour }) => {
    if (slot === 'footwear') return []
    const textile = textileOf(colour)
    return textile ? [{ slot, textile, traits: TEXTILE_TRAITS[textile] }] : []
  })
  const effects = worn.flatMap(({ slot, traits }) => {
    const effect = slot === 'lower' ? traits.lower : traits.upper
    return effect ? [effect] : []
  })
  const best = maxBy(effects, (effect) => effect.score)
  const worst = minBy(effects, (effect) => effect.score)
  const build: Pick<ScorePart, 'value' | 'note'> =
    effects.length === 0
      ? {}
      : {
          value: clamp01(meanBy(effects, (effect) => effect.score) + 0.5),
          note: worst && worst.score < 0 ? worst.text : best?.text,
        }

  const total = sumBy(worn, ({ slot }) => SHARES[slot])
  const breath =
    total === 0
      ? undefined
      : sumBy(worn, ({ slot, traits }) => SHARES[slot] * traits.breathability) / total
  const warmest = minBy(worn, ({ traits }) => traits.breathability)
  const coolest = maxBy(worn, ({ traits }) => traits.breathability)
  if (breath === undefined) return { build, climate: {} }
  if (warmth)
    return {
      build,
      climate: {
        value: clamp01((0.75 - breath) / 0.45),
        note:
          breath <= 0.45
            ? `${warmest?.traits.label} keeps the cold out`
            : `${coolest?.traits.label} is light for winter; layer up`,
      },
    }
  return {
    build,
    climate: {
      value: clamp01((breath - 0.2) / 0.7),
      note:
        breath >= 0.65
          ? `${coolest?.traits.label} breathes in the heat`
          : breath >= 0.45
            ? `Mid-weight cloth: fine most of the year, warm at midday in summer`
            : `${warmest?.traits.label} runs warm in Indian heat`,
    },
  }
}

function ownsColour(item: Item, colour: PaletteColour) {
  const main = item.colors[0]
  if (!main || main.family !== colour.family) return false
  const value = lightness(main.hex)
  return value === undefined || Math.abs(value - valueOf(colour)) <= 0.15
}

/**
 * The categories that hold the same kind of piece as a palette's, read off its name (first match
 * wins), so a red tee doesn't stand in for a red kurta; anything unnamed falls back to the slot's
 * whole group.
 */
const KINDS: Record<PaletteSlot, readonly [readonly string[], readonly string[]][]> = {
  outerwear: [
    [
      ['nehru', 'bandhgala'],
      ['Jackets', 'Blazers'],
    ],
    [['suit jacket', 'blazer'], ['Blazers']],
    [['overshirt', 'chore jacket'], ['Overshirts']],
    [['shirt'], ['Shirts', 'Overshirts']],
    [['cardigan'], ['Sweaters & knits']],
    [
      ['hoodie', 'fleece'],
      ['Hoodies & sweatshirts', 'Jackets'],
    ],
    [['jacket', 'bomber', 'windbreaker', 'windcheater', 'coat'], ['Jackets']],
  ],
  upper: [
    [['kurta'], ['Kurtas']],
    [['tee', 'henley'], ['T-shirts']],
    [['polo'], ['Polos', 'Sweaters & knits']],
    [['shirt'], ['Shirts']],
    [['knit', 'sweater', 'turtleneck', 'rollneck'], ['Sweaters & knits']],
  ],
  lower: [
    [['jeans'], ['Jeans']],
    [['shorts'], ['Shorts']],
    [['joggers'], ['Joggers & track pants']],
    [['trek pants'], ['Cargos', 'Joggers & track pants', 'Chinos & trousers']],
    [['pyjama'], ['Pyjamas', 'Chinos & trousers']],
    [['chinos', 'trousers'], ['Chinos & trousers']],
  ],
  footwear: [
    [['mojaris', 'juttis'], ['Juttis']],
    [['kolhapuris'], ['Juttis', 'Sandals & slides']],
    [['sandals', 'slides'], ['Sandals & slides']],
    [
      ['running shoes', 'training shoes', 'trainers', 'trail shoes'],
      ['Sports shoes', 'Sneakers'],
    ],
    [['sneakers'], ['Sneakers']],
    [['loafers', 'boat shoes'], ['Loafers']],
    [['boots'], ['Boots']],
    [['oxfords', 'derbies'], ['Formal shoes']],
    [['espadrilles'], ['Loafers', 'Sandals & slides']],
  ],
}

export type PalettePiece = {
  slot: PaletteSlot
  colour: PaletteColour
  /** The owned piece that matches, else a wishlist one, else none. */
  item?: Item
  /** The categories that hold this kind of piece (a kurta for a kurta), or none to use the slot's group. */
  categoryNames: readonly string[]
}

/** Each slot of a palette with the closet piece that already answers it, owned before wishlist. */
export function palettePieces(palette: ColourPalette, closet: PaletteCloset): PalettePiece[] {
  const categories = new Map(closet.categories.map((category) => [category.id, category]))
  return paletteEntries(palette).map(({ slot, colour }) => {
    const name = colour.name.toLowerCase()
    const kind = KINDS[slot].find(([words]) => words.some((word) => name.includes(word)))
    const fits = (item: Item) => {
      const category = categories.get(item.categoryId)
      if (!category) return false
      return kind ? kind[1].includes(category.name) : category.group === SLOT_GROUPS[slot]
    }
    const matching = closet.items.filter((item) => fits(item) && ownsColour(item, colour))
    const item =
      matching.find((entry) => entry.status !== 'wishlist' && entry.status !== 'retired') ??
      matching.find((entry) => entry.status === 'wishlist')
    return { slot, colour, item, categoryNames: kind?.[1] ?? [] }
  })
}

function inCloset(palette: ColourPalette, closet: PaletteCloset) {
  const found = palettePieces(palette, closet).map(({ slot, colour, item }) => {
    if (!item) return { slot, credit: 0, name: piece(colour) }
    return { slot, credit: item.status === 'wishlist' ? 0.5 : 1, name: item.name }
  })
  const names = (credit: number) =>
    found.filter((entry) => entry.credit === credit).map((entry) => entry.name)
  const owned = names(1)
  const wished = names(0.5)
  const missing = names(0)
  const note = [
    owned.length > 0 && `You own: ${owned.join(', ')}`,
    wished.length > 0 && `on the wishlist: ${wished.join(', ')}`,
    missing.length > 0 && `still to find: ${missing.join(', ')}`,
  ]
    .filter(Boolean)
    .join('; ')
  return {
    value: meanBy(found, (entry) => entry.credit),
    note: note.charAt(0).toUpperCase() + note.slice(1),
  }
}

/**
 * `weather` is the weather the palette is shown for (palette-weather.ts): on a cold day the climate
 * part asks for warm cloth, as it always does for a winter palette.
 */
export function paletteScore(
  palette: ColourPalette,
  closet: PaletteCloset,
  weather?: Weather,
): Score {
  const warmth = palette.occasion === 'Winter' || weather === 'cold'
  const { outerwear, upper, lower, footwear } = palette.colours
  const values: Values = {
    outerwear: outerwear ? valueOf(outerwear) : undefined,
    upper: valueOf(upper),
    lower: valueOf(lower),
    footwear: valueOf(footwear),
  }
  const { build, climate } = buildAndClimate(palette, warmth)
  const parts: ScorePart[] = [
    { key: 'lift', label: 'Shoulder lift', weight: 15, ...shoulderLift(values, palette) },
    { key: 'leg', label: 'Leg line', weight: 15, ...legLine(values, palette) },
    { key: 'harmony', label: 'Colour harmony', weight: 15, ...harmony(palette) },
    { key: 'occasion', label: 'Occasion fit', weight: 15, ...occasionFit(palette, values) },
    { key: 'closet', label: 'In your closet', weight: 12, ...inCloset(palette, closet) },
    { key: 'column', label: 'Slimming column', weight: 10, ...column(values, palette) },
    { key: 'build', label: 'Flatters your build', weight: 10, ...build },
    {
      key: 'climate',
      label: warmth ? 'Warmth' : 'Indian climate',
      weight: 8,
      ...climate,
    },
  ]
  return combine(
    parts.map((part) =>
      part.value === undefined ? part : { ...part, value: round(clamp01(part.value)) },
    ),
  )
}
