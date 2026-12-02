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
 * loafers for loafers) in that colour owned counts fully, one on the wishlist half. Lightness is the stylist's (CIE L*, 0..1).
 */
import type { Textile } from '../fabrics/taxonomy.ts'
import { TEXTILE_TRAITS } from '../fabrics/taxonomy.ts'
import type { Category, CategoryGroup, ColorFamily, Item } from '../model/schema.ts'
import { isAccent } from '../stylist/context.ts'
import { lightness } from '../stylist/garment.ts'
import type { ColourPalette, PaletteColour, PaletteSlot } from '../wardrobe/colour-palettes.ts'
import { PALETTE_SLOTS } from '../wardrobe/colour-palettes.ts'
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
  [['silk'], 'fluid'],
  [['leather jacket'], 'leather'],
  [['suede'], 'suede'],
  [['suit', 'blazer', 'nehru', 'wool', 'flannel trousers'], 'suiting'],
  [['denim', 'jeans'], 'denim'],
  [['training', 'running', 'track jacket', 'windbreaker'], 'performance'],
  [['hoodie', 'joggers'], 'fleece'],
  [['bomber'], 'shell'],
  [['knit', 'cardigan', 'merino'], 'fine-knit'],
  [['tee'], 'jersey'],
  [['overshirt', 'chinos', 'trousers', 'shorts', 'jacket'], 'twill'],
  [['shirt', 'kurta', 'pyjama'], 'poplin'],
]

function textileOf(colour: PaletteColour): Textile | undefined {
  const name = colour.name.toLowerCase()
  return TEXTILE_WORDS.find(([words]) => words.some((word) => name.includes(word)))?.[1]
}

function shoulderLift(top: number, bottom: number, bridged: boolean, palette: ColourPalette) {
  const gap = top - bottom
  const { upper, lower } = palette.colours
  const lift = `A lighter ${piece(upper)} over the ${piece(lower)} lifts the eye to the shoulders`
  if (gap < 0)
    return { value: 0.2, note: `A darker ${piece(upper)} pulls the eye down to the hips` }
  if (gap < 0.2)
    return { value: 0.5 + gap * 1.5, note: `Top and bottoms sit close in tone; little lift` }
  if (gap < 0.3) return { value: 0.85 + (gap - 0.2) * 1.5, note: lift }
  if (gap <= 0.45) return { value: 1, note: lift }
  if (gap <= 0.55) return { value: 1 - (gap - 0.45) * 1.2, note: lift }
  return bridged
    ? { value: 0.8, note: `The ${piece(palette.colours.outerwear)} bridges the light–dark break` }
    : { value: 0.4, note: 'A hard light–dark break at the waist' }
}

function legLine(bottom: number, shoes: number, palette: ColourPalette) {
  const gap = Math.abs(bottom - shoes)
  const { lower, footwear } = palette.colours
  const note =
    gap <= 0.12
      ? `The ${piece(lower)} and ${piece(footwear)} in one tone make one long leg line`
      : gap <= 0.25
        ? `The ${piece(footwear)} sit close to the ${piece(lower)}, so the leg reads long`
        : `The ${piece(footwear)} stand apart from the ${piece(lower)} and cut the leg`
  return { value: clamp01(1 - Math.max(0, gap - 0.03) * 2.2), note }
}

function column(layer: number, top: number, palette: ColourPalette) {
  const gap = top - layer
  const { outerwear, upper } = palette.colours
  if (gap < 0.25)
    return { value: 0.4, note: `The ${piece(outerwear)} is close to the top, so no column` }
  return {
    value: clamp01(0.7 + ((gap - 0.25) / 0.3) * 0.3),
    note: `The darker ${piece(outerwear)} frames the ${piece(upper)} in a slimming column`,
  }
}

function harmony(palette: ColourPalette) {
  const colours = PALETTE_SLOTS.map((slot) => ({ slot, colour: palette.colours[slot] }))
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

function occasionFit(palette: ColourPalette, values: Record<PaletteSlot, number>) {
  const mean = PALETTE_SLOTS.reduce((sum, slot) => sum + values[slot], 0) / PALETTE_SLOTS.length
  const accent = PALETTE_SLOTS.some((slot) =>
    isAccent(palette.colours[slot].family, SLOT_GROUPS[slot]),
  )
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
      if (mean >= 0.65) return { value: 1, note: 'Light colours stay cool in the sun' }
      if (mean >= 0.5) return { value: 0.8, note: 'Mid tones for the sun' }
      return { value: 0.55, note: 'Dark colours soak up the heat' }
    case 'Gym':
      return values.lower <= 0.45
        ? { value: 1, note: 'Dark below hides sweat and chalk' }
        : { value: 0.8, note: 'Light bottoms show sweat' }
    case 'Running':
      return accent && values.upper >= 0.45
        ? { value: 1, note: 'A bright top keeps him visible on the road' }
        : { value: 0.6, note: 'Hard to spot on the road' }
    default:
      return mean >= 0.4 && mean <= 0.8
        ? { value: 1, note: 'Easy everyday tones' }
        : { value: 0.85, note: mean < 0.4 ? 'Dark for the daytime' : 'Very light for every day' }
  }
}

function buildAndClimate(palette: ColourPalette) {
  const worn = (['outerwear', 'upper', 'lower'] as const).flatMap((slot) => {
    const textile = textileOf(palette.colours[slot])
    return textile ? [{ slot, textile, traits: TEXTILE_TRAITS[textile] }] : []
  })
  const effects = worn.flatMap(({ slot, traits }) => {
    const effect = slot === 'lower' ? traits.lower : traits.upper
    return effect ? [effect] : []
  })
  const best = [...effects].sort((a, b) => b.score - a.score)[0]
  const worst = [...effects].sort((a, b) => a.score - b.score)[0]
  const build: Pick<ScorePart, 'value' | 'note'> =
    effects.length === 0
      ? {}
      : {
          value: clamp01(
            effects.reduce((sum, effect) => sum + effect.score, 0) / effects.length + 0.5,
          ),
          note: worst && worst.score < 0 ? worst.text : best?.text,
        }

  const shares: Record<'outerwear' | 'upper' | 'lower', number> = {
    outerwear: 0.25,
    upper: 0.4,
    lower: 0.35,
  }
  const total = worn.reduce((sum, { slot }) => sum + shares[slot], 0)
  const breath =
    total === 0
      ? undefined
      : worn.reduce((sum, { slot, traits }) => sum + shares[slot] * traits.breathability, 0) / total
  const warmest = [...worn].sort((a, b) => a.traits.breathability - b.traits.breathability)[0]
  const coolest = [...worn].sort((a, b) => b.traits.breathability - a.traits.breathability)[0]
  const climate: Pick<ScorePart, 'value' | 'note'> =
    breath === undefined
      ? {}
      : {
          value: clamp01((breath - 0.2) / 0.7),
          note:
            breath >= 0.65
              ? `${coolest?.traits.label} breathes in the heat`
              : breath >= 0.45
                ? `Mid-weight cloth: fine most of the year, warm at midday in summer`
                : `${warmest?.traits.label} runs warm in Indian heat`,
        }
  return { build, climate }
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
    [['nehru'], ['Jackets', 'Blazers']],
    [['suit jacket', 'blazer'], ['Blazers']],
    [['overshirt', 'chore jacket'], ['Overshirts']],
    [['shirt'], ['Shirts', 'Overshirts']],
    [['cardigan'], ['Sweaters & knits']],
    [['hoodie'], ['Hoodies & sweatshirts']],
    [['jacket', 'bomber', 'windbreaker'], ['Jackets']],
  ],
  upper: [
    [['kurta'], ['Kurtas']],
    [['tee'], ['T-shirts']],
    [['polo'], ['Polos', 'Sweaters & knits']],
    [['shirt'], ['Shirts']],
    [['knit'], ['Sweaters & knits']],
  ],
  lower: [
    [['jeans'], ['Jeans']],
    [['shorts'], ['Shorts']],
    [['joggers'], ['Joggers & track pants']],
    [['pyjama'], ['Pyjamas', 'Chinos & trousers']],
    [['chinos', 'trousers'], ['Chinos & trousers']],
  ],
  footwear: [
    [['mojaris', 'juttis'], ['Juttis']],
    [['kolhapuris'], ['Juttis', 'Sandals & slides']],
    [
      ['running shoes', 'training shoes', 'trainers'],
      ['Sports shoes', 'Sneakers'],
    ],
    [['sneakers'], ['Sneakers']],
    [['loafers'], ['Loafers']],
    [['boots'], ['Boots']],
    [['oxfords', 'derbies'], ['Formal shoes']],
    [['espadrilles'], ['Loafers', 'Sandals & slides']],
  ],
}

function inCloset(palette: ColourPalette, closet: PaletteCloset) {
  const categories = new Map(closet.categories.map((category) => [category.id, category]))
  const fits = (slot: PaletteSlot, item: Item) => {
    const category = categories.get(item.categoryId)
    if (!category) return false
    const name = palette.colours[slot].name.toLowerCase()
    const kind = KINDS[slot].find(([words]) => words.some((word) => name.includes(word)))
    return kind ? kind[1].includes(category.name) : category.group === SLOT_GROUPS[slot]
  }
  const found = PALETTE_SLOTS.map((slot) => {
    const colour = palette.colours[slot]
    const matching = closet.items.filter((item) => fits(slot, item) && ownsColour(item, colour))
    const owned = matching.find((item) => item.status !== 'wishlist' && item.status !== 'retired')
    if (owned) return { slot, credit: 1, name: owned.name }
    const wished = matching.find((item) => item.status === 'wishlist')
    if (wished) return { slot, credit: 0.5, name: wished.name }
    return { slot, credit: 0, name: piece(colour) }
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
    value: found.reduce((sum, entry) => sum + entry.credit, 0) / found.length,
    note: note.charAt(0).toUpperCase() + note.slice(1),
  }
}

export function paletteScore(palette: ColourPalette, closet: PaletteCloset): Score {
  const values = Object.fromEntries(
    PALETTE_SLOTS.map((slot) => [slot, valueOf(palette.colours[slot])]),
  ) as Record<PaletteSlot, number>
  const bridged = values.outerwear <= values.upper - 0.25
  const { build, climate } = buildAndClimate(palette)
  const parts: ScorePart[] = [
    {
      key: 'lift',
      label: 'Shoulder lift',
      weight: 15,
      ...shoulderLift(values.upper, values.lower, bridged, palette),
    },
    {
      key: 'leg',
      label: 'Leg line',
      weight: 15,
      ...legLine(values.lower, values.footwear, palette),
    },
    { key: 'harmony', label: 'Colour harmony', weight: 15, ...harmony(palette) },
    { key: 'occasion', label: 'Occasion fit', weight: 15, ...occasionFit(palette, values) },
    { key: 'closet', label: 'In your closet', weight: 12, ...inCloset(palette, closet) },
    {
      key: 'column',
      label: 'Slimming column',
      weight: 10,
      ...column(values.outerwear, values.upper, palette),
    },
    { key: 'build', label: 'Flatters your build', weight: 10, ...build },
    { key: 'climate', label: 'Indian climate', weight: 8, ...climate },
  ]
  return combine(
    parts.map((part) =>
      part.value === undefined ? part : { ...part, value: round(clamp01(part.value)) },
    ),
  )
}
