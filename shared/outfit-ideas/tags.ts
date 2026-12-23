/**
 * The outfit generator's tags: an occasion or a festival, a season or weather, moods, pieces
 * (categories), colours and fabrics. A tag id is "<kind>:<key>"; readIdeaTags turns a selection
 * into a request, and addIdeaTag keeps a selection consistent (one occasion or festival, a season
 * or a weather, no conflicting moods).
 */
import { mean } from 'es-toolkit'
import type { Textile } from '../fabrics/taxonomy.ts'
import { TEXTILE_TRAITS, TEXTILES } from '../fabrics/taxonomy.ts'
import type { ColorFamily, Season, Weather } from '../model/schema.ts'
import { COLOR_FAMILIES, SEASONS } from '../model/schema.ts'
import type { StylistContext } from '../stylist/context.ts'
import { capitalise, isAccent, profileLookup } from '../stylist/context.ts'
import type { DayType } from '../stylist/day-types.ts'
import type { GarmentProfile } from '../stylist/garment.ts'
import type { LookPieces } from '../stylist/look-search.ts'
import type { IdeaFestival } from './festivals.ts'
import { IDEA_FESTIVALS, festivalHint, upcomingFestivals } from './festivals.ts'

export const IDEA_TAG_KINDS = [
  'occasion',
  'festival',
  'season',
  'weather',
  'mood',
  'piece',
  'colour',
  'fabric',
] as const
export type IdeaTagKind = (typeof IDEA_TAG_KINDS)[number]

export const IDEA_TAG_KIND_LABELS: Record<IdeaTagKind, string> = {
  occasion: 'Occasion',
  festival: 'Festival',
  season: 'Season',
  weather: 'Weather',
  mood: 'Mood',
  piece: 'Pieces',
  colour: 'Colour',
  fabric: 'Fabric',
}

/** A tag id is "<kind>:<key>", e.g. "occasion:date", "fabric:linen", "piece:<category id>". */
export type IdeaTag = {
  id: string
  kind: IdeaTagKind
  label: string
  /** Shown on hover: a festival's date and what to wear. */
  hint?: string
}

export type IdeaOccasion = {
  label: string
  /** The planner's day type whose mood the look follows. */
  type: DayType
  /** For sentences: "the office". */
  phrase: string
  /** Target dress level, 1 (gym) to 5 (formal); the day type's when absent. */
  formality?: number
  /** Closet occasion names whose pieces suit it (children count too). */
  occasions?: readonly string[]
  /** The closet occasion a saved look is filed under. */
  saveAs: string
  /** Where an image prompt places the look. */
  setting: string
}

export const IDEA_OCCASIONS: Readonly<Record<string, IdeaOccasion>> = {
  everyday: {
    label: 'Everyday',
    type: 'everyday',
    phrase: 'an everyday look',
    saveAs: 'everyday',
    setting: 'a sunny city street in the morning',
  },
  street: {
    label: 'Street',
    type: 'street',
    phrase: 'a street look',
    saveAs: 'casual',
    setting: 'an urban street with concrete and murals',
  },
  date: {
    label: 'Date night',
    type: 'date',
    phrase: 'a date night',
    saveAs: 'date',
    setting: 'a candle-lit restaurant terrace at dusk',
  },
  party: {
    label: 'Party',
    type: 'party',
    phrase: 'a party',
    saveAs: 'party',
    setting: 'a lively rooftop bar at night',
  },
  office: {
    label: 'Office',
    type: 'everyday',
    phrase: 'the office',
    formality: 3.1,
    occasions: ['office', 'smart casual'],
    saveAs: 'office',
    setting: 'a bright, modern office',
  },
  'smart-casual': {
    label: 'Smart casual',
    type: 'everyday',
    phrase: 'a smart-casual day',
    formality: 2.9,
    occasions: ['smart casual', 'everyday', 'casual'],
    saveAs: 'smart casual',
    setting: 'a café with tall windows',
  },
  weekend: {
    label: 'Weekend',
    type: 'street',
    phrase: 'the weekend',
    formality: 2.3,
    occasions: ['weekend', 'casual'],
    saveAs: 'weekend',
    setting: 'a weekend market',
  },
  travel: {
    label: 'Travel',
    type: 'street',
    phrase: 'a travel day',
    formality: 2.2,
    occasions: ['travel', 'casual'],
    saveAs: 'travel',
    setting: 'an airport terminal',
  },
  beach: {
    label: 'Beach',
    type: 'everyday',
    phrase: 'the beach',
    formality: 2,
    occasions: ['beach', 'weekend', 'travel'],
    saveAs: 'beach',
    setting: 'a beach promenade at golden hour',
  },
  event: {
    label: 'Event',
    type: 'party',
    phrase: 'an event',
    formality: 3.8,
    occasions: ['events', 'formal', 'party'],
    saveAs: 'events',
    setting: 'an elegant evening event',
  },
}

const WEATHER_TAGS = {
  hot: 'Hot day',
  rainy: 'Rainy day',
  cold: 'Cold day',
} satisfies Partial<Record<Weather, string>>
const WEATHER_KEYS = ['hot', 'rainy', 'cold'] as const

type Mood = {
  label: string
  /** Moods that can't both hold. */
  conflicts?: readonly string[]
  test: (look: LookPieces) => boolean
  text: string
}

export const clothes = (look: LookPieces) =>
  look.layer ? [look.layer, look.top, look.bottom] : [look.top, look.bottom]
export const allPieces = (look: LookPieces) => [...clothes(look), look.shoes]
const average = (values: readonly number[]) => (values.length ? mean(values) : 0)
const textured = (p: GarmentProfile) =>
  p.textured || (p.fabric ? TEXTILE_TRAITS[p.fabric.textile].texture === 2 : false)

export const IDEA_MOODS: Readonly<Record<string, Mood>> = {
  resort: {
    label: 'Resort',
    test: (look) => average(allPieces(look).map((p) => p.resort)) >= 0.55,
    text: 'A relaxed resort feel, as asked',
  },
  minimal: {
    label: 'Minimal',
    conflicts: ['print'],
    test: (look) => clothes(look).every((p) => !p.patterned && !isAccent(p.family, p.group)),
    text: 'Minimal: solid neutrals only',
  },
  layered: {
    label: 'Layered',
    test: (look) => look.layer !== undefined,
    text: 'Layered, as asked',
  },
  tonal: {
    label: 'Tonal',
    test: (look) => {
      const values = clothes(look).map((p) => p.value)
      return Math.max(...values) - Math.min(...values) <= 0.3
    },
    text: 'Tonal: every piece in a close shade',
  },
  light: {
    label: 'Light and airy',
    conflicts: ['dark'],
    test: (look) => average(clothes(look).map((p) => p.value)) >= 0.6,
    text: 'A light, airy palette',
  },
  dark: {
    label: 'Dark palette',
    conflicts: ['light'],
    test: (look) => average(clothes(look).map((p) => p.value)) <= 0.35,
    text: 'A deep, dark palette',
  },
  smart: {
    label: 'Smart',
    conflicts: ['relaxed'],
    test: (look) => average(allPieces(look).map((p) => p.formality)) >= 2.9,
    text: 'Smart, as asked',
  },
  relaxed: {
    label: 'Relaxed',
    conflicts: ['smart'],
    test: (look) => average(allPieces(look).map((p) => p.formality)) <= 2.6,
    text: 'Relaxed, as asked',
  },
  textured: {
    label: 'Textured',
    test: (look) => clothes(look).some(textured),
    text: 'Texture where it counts',
  },
  print: {
    label: 'One print',
    conflicts: ['minimal'],
    test: (look) => clothes(look).filter((p) => p.patterned).length === 1,
    text: 'One print against solids',
  },
}

const COLOUR_LABELS: Partial<Record<ColorFamily, string>> = { multi: 'Multicolour' }

const tagId = (kind: IdeaTagKind, key: string) => `${kind}:${key}`

export function splitTag(id: string): [IdeaTagKind, string] | undefined {
  const at = id.indexOf(':')
  const kind = IDEA_TAG_KINDS.find((entry) => entry === id.slice(0, at))
  return kind ? [kind, id.slice(at + 1)] : undefined
}

const SLOT_ORDER: Record<string, number> = { top: 0, layer: 1, bottom: 2, shoes: 3 }

/** Where a look's pieces come from: the closet (active pieces) unless left out, and the wishlist
 * when asked. */
export type PieceSources = { includeCloset?: boolean; includeWishlist?: boolean }

function stylable(
  ctx: StylistContext,
  { includeCloset = true, includeWishlist = false }: PieceSources,
) {
  const profileOf = profileLookup(ctx.categories)
  return ctx.items
    .filter(
      (item) =>
        (includeCloset && item.status === 'active') ||
        (includeWishlist && item.status === 'wishlist'),
    )
    .map(profileOf)
    .filter((p) => p.slot in SLOT_ORDER && !p.specialist)
}

/** Every tag the pieces can answer, in a stable order (kinds, then each kind's own order). */
export function ideaTags(ctx: StylistContext, sources: PieceSources = {}): IdeaTag[] {
  const tags: IdeaTag[] = []
  for (const [key, occasion] of Object.entries(IDEA_OCCASIONS))
    tags.push({ id: tagId('occasion', key), kind: 'occasion', label: occasion.label })
  for (const [key, festival] of Object.entries(IDEA_FESTIVALS))
    tags.push({
      id: tagId('festival', key),
      kind: 'festival',
      label: festival.label,
      hint: festivalHint(festival, ctx.today),
    })
  for (const season of SEASONS)
    tags.push({ id: tagId('season', season), kind: 'season', label: capitalise(season) })
  for (const [weather, label] of Object.entries(WEATHER_TAGS))
    tags.push({ id: tagId('weather', weather), kind: 'weather', label })
  for (const [key, mood] of Object.entries(IDEA_MOODS))
    tags.push({ id: tagId('mood', key), kind: 'mood', label: mood.label })

  const pieces = stylable(ctx, sources)
  const categoryIds = new Set(pieces.map((p) => p.item.categoryId))
  const categories = ctx.categories
    .filter((category) => categoryIds.has(category.id))
    .map((category) => ({
      category,
      slot: pieces.find((p) => p.item.categoryId === category.id)?.slot ?? 'top',
    }))
    .sort(
      (a, b) =>
        (SLOT_ORDER[a.slot] ?? 9) - (SLOT_ORDER[b.slot] ?? 9) ||
        a.category.sortOrder - b.category.sortOrder,
    )
  for (const { category } of categories)
    tags.push({ id: tagId('piece', category.id), kind: 'piece', label: category.name })

  const worn = pieces.filter((p) => p.slot !== 'shoes')
  const families = new Set(worn.flatMap((p) => p.item.colors.map((color) => color.family)))
  for (const family of COLOR_FAMILIES) {
    if (families.has(family))
      tags.push({
        id: tagId('colour', family),
        kind: 'colour',
        label: COLOUR_LABELS[family] ?? capitalise(family),
      })
  }
  const textiles = new Set(worn.flatMap((p) => (p.fabric ? [p.fabric.textile] : [])))
  for (const textile of TEXTILES) {
    if (textiles.has(textile))
      tags.push({
        id: tagId('fabric', textile),
        kind: 'fabric',
        label: TEXTILE_TRAITS[textile].label,
      })
  }
  return tags
}

/**
 * The tags to start from when nothing is picked: the next two festivals within a fortnight, then
 * the occasions.
 */
export function ideaStarters(tags: readonly IdeaTag[], today: string): IdeaTag[] {
  const byId = new Map(tags.map((tag) => [tag.id, tag]))
  return [
    ...upcomingFestivals(today).flatMap((key) => byId.get(tagId('festival', key)) ?? []),
    ...tags.filter((tag) => tag.kind === 'occasion'),
  ]
}

/** What a set of tag ids asks for. Unknown ids are ignored; later picks win for single kinds. */
export type IdeaRequest = {
  occasionKey: string
  /** The festival's own when one is picked (a festival stands in for the occasion). */
  occasion: IdeaOccasion
  occasionChosen: boolean
  festival?: IdeaFestival
  season?: Season
  weather?: Weather
  moods: string[]
  categoryIds: string[]
  colours: ColorFamily[]
  fabrics: Textile[]
}

export function readIdeaTags(ids: readonly string[]): IdeaRequest {
  const request: IdeaRequest = {
    occasionKey: 'everyday',
    occasion: IDEA_OCCASIONS.everyday ?? everydayFallback(),
    occasionChosen: false,
    moods: [],
    categoryIds: [],
    colours: [],
    fabrics: [],
  }
  for (const id of ids) {
    const parts = splitTag(id)
    if (!parts) continue
    const [kind, key] = parts
    switch (kind) {
      case 'occasion': {
        const occasion = IDEA_OCCASIONS[key]
        if (!occasion) break
        request.occasionKey = key
        request.occasion = occasion
        request.occasionChosen = true
        request.festival = undefined
        break
      }
      case 'festival': {
        const festival = IDEA_FESTIVALS[key]
        if (!festival) break
        request.occasionKey = key
        request.occasion = festival
        request.occasionChosen = true
        request.festival = festival
        break
      }
      case 'season': {
        const season = SEASONS.find((entry) => entry === key)
        if (!season) break
        request.season = season
        request.weather = undefined
        break
      }
      case 'weather': {
        const weather = WEATHER_KEYS.find((entry) => entry === key)
        if (!weather) break
        request.weather = weather
        request.season = undefined
        break
      }
      case 'mood':
        if (IDEA_MOODS[key]) request.moods.push(key)
        break
      case 'piece':
        request.categoryIds.push(key)
        break
      case 'colour': {
        const family = COLOR_FAMILIES.find((entry) => entry === key)
        if (family) request.colours.push(family)
        break
      }
      case 'fabric': {
        const textile = TEXTILES.find((entry) => entry === key)
        if (textile) request.fabrics.push(textile)
        break
      }
    }
  }
  // A festival brings its season, unless a season or the weather is picked.
  if (request.festival && !request.season && !request.weather)
    request.season = request.festival.season
  return request
}

function everydayFallback(): IdeaOccasion {
  return {
    label: 'Everyday',
    type: 'everyday',
    phrase: 'an everyday look',
    saveAs: 'everyday',
    setting: 'a city street',
  }
}

/**
 * Adds a tag to a selection: a second occasion or festival replaces the first, a season replaces
 * a weather and the other way round, and a mood drops the moods it conflicts with.
 */
export function addIdeaTag(selected: readonly string[], id: string): string[] {
  const parts = splitTag(id)
  if (!parts || selected.includes(id)) return [...selected]
  const [kind, key] = parts
  const conflicts = kind === 'mood' ? (IDEA_MOODS[key]?.conflicts ?? []) : []
  return [
    ...selected.filter((other) => {
      const [otherKind, otherKey] = splitTag(other) ?? []
      if (kind === 'occasion' || kind === 'festival')
        return otherKind !== 'occasion' && otherKind !== 'festival'
      if (kind === 'season' || kind === 'weather')
        return otherKind !== 'season' && otherKind !== 'weather'
      return !(otherKind === 'mood' && otherKey !== undefined && conflicts.includes(otherKey))
    }),
    id,
  ]
}
