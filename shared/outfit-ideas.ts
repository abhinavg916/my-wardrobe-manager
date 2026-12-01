/**
 * The outfit generator. The owner picks tags (an occasion, a season or weather, moods, pieces,
 * colours, fabrics); after every pick the five tags most worth adding next are predicted from
 * what the closet can actually make; on submit, a handful of different looks are built with the
 * weekly planner's scoring (week-plan.ts → searchLooks), each with its reasons.
 *
 * Predictions come from the looks themselves: for the current tags, the best few dozen looks are
 * found, and a tag is worth suggesting when it narrows them without emptying them (about half the
 * good looks have it), so every suggested tag leads somewhere.
 *
 * Feedback on earlier suggestions steers the search, the rule-based first step of learning the
 * owner's taste (product/learning-suggestions.md): a skipped look never comes back, and pieces
 * and pairs from saved or worn looks rank higher while those from skipped looks rank lower.
 *
 * Like the planner, everything is a pure function of the closet data, the tags and the seed.
 */
import type { Textile } from './fabrics.ts'
import { TEXTILE_TRAITS, TEXTILES } from './fabrics.ts'
import type { GarmentProfile } from './garment.ts'
import { piece } from './garment.ts'
import type { ColorFamily, Feedback, Item, Season, Weather } from './schema.ts'
import { COLOR_FAMILIES, SEASONS } from './schema.ts'
import { seasonOf } from './seasons.ts'
import type { StylistContext } from './stylist.ts'
import { capitalise, isAccent, profileLookup } from './stylist.ts'
import type { DayType, LookPieces, LookReason, LookSearchResult } from './week-plan.ts'
import { dayFit, searchLooks } from './week-plan.ts'

// ---------------------------------------------------------------------------------------------
// Tags

export const IDEA_TAG_KINDS = [
  'occasion',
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
  season: 'Season',
  weather: 'Weather',
  mood: 'Mood',
  piece: 'Pieces',
  colour: 'Colour',
  fabric: 'Fabric',
}

/** A tag id is "<kind>:<key>", e.g. "occasion:date", "fabric:linen", "piece:<category id>". */
export type IdeaTag = { id: string; kind: IdeaTagKind; label: string }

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

const clothes = (look: LookPieces) =>
  look.layer ? [look.layer, look.top, look.bottom] : [look.top, look.bottom]
const allPieces = (look: LookPieces) => [...clothes(look), look.shoes]
const mean = (values: readonly number[]) =>
  values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0
const textured = (p: GarmentProfile) =>
  p.textured || (p.fabric ? TEXTILE_TRAITS[p.fabric.textile].texture === 2 : false)

export const IDEA_MOODS: Readonly<Record<string, Mood>> = {
  resort: {
    label: 'Resort',
    test: (look) => mean(allPieces(look).map((p) => p.resort)) >= 0.55,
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
    test: (look) => mean(clothes(look).map((p) => p.value)) >= 0.6,
    text: 'A light, airy palette',
  },
  dark: {
    label: 'Dark palette',
    conflicts: ['light'],
    test: (look) => mean(clothes(look).map((p) => p.value)) <= 0.35,
    text: 'A deep, dark palette',
  },
  smart: {
    label: 'Smart',
    conflicts: ['relaxed'],
    test: (look) => mean(allPieces(look).map((p) => p.formality)) >= 2.9,
    text: 'Smart, as asked',
  },
  relaxed: {
    label: 'Relaxed',
    conflicts: ['smart'],
    test: (look) => mean(allPieces(look).map((p) => p.formality)) <= 2.6,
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

function splitTag(id: string): [IdeaTagKind, string] | undefined {
  const at = id.indexOf(':')
  const kind = IDEA_TAG_KINDS.find((entry) => entry === id.slice(0, at))
  return kind ? [kind, id.slice(at + 1)] : undefined
}

const SLOT_ORDER: Record<string, number> = { top: 0, layer: 1, bottom: 2, shoes: 3 }

/** Pieces a look can use: owned and active, plus the wishlist when asked. */
function stylable(ctx: StylistContext, includeWishlist: boolean) {
  const profileOf = profileLookup(ctx.categories)
  return ctx.items
    .filter((item) => item.status === 'active' || (includeWishlist && item.status === 'wishlist'))
    .map(profileOf)
    .filter((p) => p.slot in SLOT_ORDER && !p.specialist)
}

/** Every tag the closet can answer, in a stable order (kinds, then each kind's own order). */
export function ideaTags(ctx: StylistContext, includeWishlist = false): IdeaTag[] {
  const tags: IdeaTag[] = []
  for (const [key, occasion] of Object.entries(IDEA_OCCASIONS))
    tags.push({ id: tagId('occasion', key), kind: 'occasion', label: occasion.label })
  for (const season of SEASONS)
    tags.push({ id: tagId('season', season), kind: 'season', label: capitalise(season) })
  for (const [weather, label] of Object.entries(WEATHER_TAGS))
    tags.push({ id: tagId('weather', weather), kind: 'weather', label })
  for (const [key, mood] of Object.entries(IDEA_MOODS))
    tags.push({ id: tagId('mood', key), kind: 'mood', label: mood.label })

  const pieces = stylable(ctx, includeWishlist)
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

/** What a set of tag ids asks for. Unknown ids are ignored; later picks win for single kinds. */
export type IdeaRequest = {
  occasionKey: string
  occasion: IdeaOccasion
  occasionChosen: boolean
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
 * Adds a tag to a selection: a second occasion replaces the first, a season replaces a weather
 * and the other way round, and a mood drops the moods it conflicts with.
 */
export function addIdeaTag(selected: readonly string[], id: string): string[] {
  const parts = splitTag(id)
  if (!parts || selected.includes(id)) return [...selected]
  const [kind, key] = parts
  const conflicts = kind === 'mood' ? (IDEA_MOODS[key]?.conflicts ?? []) : []
  return [
    ...selected.filter((other) => {
      const [otherKind, otherKey] = splitTag(other) ?? []
      if (kind === 'occasion') return otherKind !== 'occasion'
      if (kind === 'season' || kind === 'weather')
        return otherKind !== 'season' && otherKind !== 'weather'
      return !(otherKind === 'mood' && otherKey !== undefined && conflicts.includes(otherKey))
    }),
    id,
  ]
}

// ---------------------------------------------------------------------------------------------
// Taste from feedback

type Taste = {
  items: Map<string, number>
  pairs: Map<string, number>
  skipped: (readonly string[])[]
}

const VERDICT_WEIGHTS: Record<Feedback['verdict'], number> = { saved: 1, worn: 1.5, skipped: -1 }
const pairKey = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`)

function tasteOf(feedback: readonly Feedback[]): Taste {
  const taste: Taste = { items: new Map(), pairs: new Map(), skipped: [] }
  for (const entry of feedback) {
    const weight = VERDICT_WEIGHTS[entry.verdict]
    if (entry.verdict === 'skipped') taste.skipped.push(entry.itemIds)
    entry.itemIds.forEach((id, index) => {
      taste.items.set(id, (taste.items.get(id) ?? 0) + weight)
      for (const other of entry.itemIds.slice(index + 1)) {
        const key = pairKey(id, other)
        taste.pairs.set(key, (taste.pairs.get(key) ?? 0) + weight)
      }
    })
  }
  return taste
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

function tasteNote(look: LookPieces, taste: Taste): LookReason | undefined {
  const pieces = allPieces(look)
  let total = 0
  let liked: [GarmentProfile, GarmentProfile, number] | undefined
  let disliked: [GarmentProfile, GarmentProfile, number] | undefined
  for (let i = 0; i < pieces.length; i++) {
    for (let j = i + 1; j < pieces.length; j++) {
      const a = pieces[i]
      const b = pieces[j]
      if (!a || !b) continue
      const weight = taste.pairs.get(pairKey(a.item.id, b.item.id)) ?? 0
      total += weight
      if (weight > (liked?.[2] ?? 0)) liked = [a, b, weight]
      if (weight < (disliked?.[2] ?? 0)) disliked = [a, b, weight]
    }
  }
  if (total > 0 && liked)
    return {
      parameter: 'history',
      score: Math.min(0.3 * total, 0.9),
      text: `You've liked ${piece(liked[0])} with ${piece(liked[1])} before`,
    }
  if (total < 0 && disliked)
    return {
      parameter: 'history',
      score: Math.max(0.3 * total, -0.9),
      text: `You skipped a look with ${piece(disliked[0])} and ${piece(disliked[1])}`,
    }
  return undefined
}

// ---------------------------------------------------------------------------------------------
// Searching and picking

export type IdeaOptions = {
  tags: readonly string[]
  /** YYYY-MM-DD, the owner's local date. */
  today: string
  includeWishlist?: boolean
  feedback?: readonly Feedback[]
  seed?: number
  /** How many different looks to return, best first. */
  count?: number
}

export type OutfitIdea = {
  /** Sorted ids of the core pieces (no accessory): identifies the combination. */
  key: string
  /** In wearing order: layer, top, bottoms, shoes, then an accessory. */
  itemIds: string[]
  score: number
  reasons: LookReason[]
  /** The stylist's total per parameter, kept with feedback for learning later. */
  scores: Record<string, number>
  /** A saved outfit with exactly these core pieces. */
  outfitId?: string
  onWishlist: boolean
}

export type IdeaExploration = {
  request: IdeaRequest
  season: Season
  available: number
  missing: LookSearchResult['missing']
  /** Different looks, best first. */
  looks: OutfitIdea[]
  /** The tags most worth adding next. */
  next: IdeaTag[]
}

const contains = (look: LookPieces, test: (p: GarmentProfile) => boolean, shoes = false) =>
  (shoes ? allPieces(look) : clothes(look)).some(test)

/** Whether a look already answers a tag (used for the hard filters and the predictions). */
function answers(look: LookPieces, kind: IdeaTagKind, key: string): boolean {
  switch (kind) {
    case 'mood':
      return IDEA_MOODS[key]?.test(look) ?? false
    case 'piece':
      return contains(look, (p) => p.item.categoryId === key, true)
    case 'colour':
      return contains(look, (p) => p.item.colors.some((color) => color.family === key))
    case 'fabric':
      return contains(look, (p) => p.fabric?.textile === key)
    default:
      return true
  }
}

function requestTags(request: IdeaRequest): [IdeaTagKind, string][] {
  return [
    ...request.moods.map((key): [IdeaTagKind, string] => ['mood', key]),
    ...request.categoryIds.map((key): [IdeaTagKind, string] => ['piece', key]),
    ...request.colours.map((key): [IdeaTagKind, string] => ['colour', key]),
    ...request.fabrics.map((key): [IdeaTagKind, string] => ['fabric', key]),
  ]
}

const differs = (a: readonly string[], b: readonly string[]) =>
  a.filter((id) => !b.includes(id)).length

/** Looks for the tags, plus the tags worth adding next. */
export function exploreIdeas(ctx: StylistContext, options: IdeaOptions): IdeaExploration {
  const request = readIdeaTags(options.tags)
  const taste = tasteOf(options.feedback ?? [])
  const wanted = requestTags(request)
  const { occasion } = request

  const result = searchLooks(
    ctx,
    {
      date: options.today,
      type: occasion.type,
      label: occasion.label,
      phrase: occasion.phrase,
      formality: occasion.formality,
      occasions: occasion.occasions,
      season: request.season,
      weather: request.weather,
      includeWishlist: options.includeWishlist,
      seed: options.seed ?? 1,
      boost: (p) => {
        let boost = 0.2 * clamp(taste.items.get(p.item.id) ?? 0, -3, 3)
        for (const [kind, key] of wanted) {
          if (kind === 'piece' && p.item.categoryId === key) boost += 2.5
          if (p.slot === 'shoes') continue
          if (kind === 'colour' && p.item.colors.some((color) => color.family === key)) boost += 1.5
          if (kind === 'fabric' && p.fabric?.textile === key) boost += 2
        }
        return boost
      },
      judge: (look) => {
        const notes: LookReason[] = []
        for (const [kind, key] of wanted) {
          if (!answers(look, kind, key)) return undefined
          const mood = kind === 'mood' ? IDEA_MOODS[key] : undefined
          if (mood) notes.push({ parameter: 'aesthetic', score: 0.3, text: mood.text })
        }
        const ids = allPieces(look).map((p) => p.item.id)
        if (taste.skipped.some((skipped) => ids.every((id) => skipped.includes(id))))
          return undefined
        const note = tasteNote(look, taste)
        if (note) notes.push(note)
        return notes
      },
    },
    800,
  )

  // Variety first: each top once, a layer or bottoms at most twice, shoes three times; then twice
  // those limits, then anything at least two pieces different.
  const count = options.count ?? 18
  const picked: (typeof result.looks)[number][] = []
  const uses = new Map<string, number>()
  const caps = { top: 1, layer: 2, bottom: 2, shoes: 3 } as const
  const slots = (look: LookPieces) =>
    (Object.keys(caps) as (keyof typeof caps)[]).flatMap((slot) => {
      const p = look[slot]
      return p ? [{ slot, id: p.item.id }] : []
    })
  for (const stretch of [1, 2, Infinity]) {
    for (const look of result.looks) {
      if (picked.length >= count) break
      if (picked.includes(look)) continue
      const parts = slots(look.pieces)
      if (parts.some(({ slot, id }) => (uses.get(id) ?? 0) >= caps[slot] * stretch)) continue
      if (picked.some((other) => differs(look.itemIds, other.itemIds) < 2)) continue
      picked.push(look)
      for (const { id } of parts) uses.set(id, (uses.get(id) ?? 0) + 1)
    }
  }
  const byId = new Map(ctx.items.map((item) => [item.id, item]))
  const accessory = result.evening ? undefined : result.accessories[0]
  const looks = picked.map((look): OutfitIdea => {
    const itemIds = accessory ? [...look.itemIds, accessory] : look.itemIds
    return {
      key: look.key,
      itemIds,
      score: look.score,
      reasons: look.reasons,
      scores: Object.fromEntries(look.reasons.map((reason) => [reason.parameter, reason.score])),
      outfitId: look.outfitId,
      onWishlist: itemIds.some((id) => byId.get(id)?.status === 'wishlist'),
    }
  })

  return {
    request,
    season: result.season,
    available: result.available,
    missing: result.missing,
    looks,
    next: predictTags(ctx, request, result, options),
  }
}

/**
 * The five tags most worth adding next. Occasions are judged by how well the current looks suit
 * them, seasons by how many looks they keep; any other tag by how it splits the best looks: one
 * that about half of them answer narrows the choice without emptying it.
 */
function predictTags(
  ctx: StylistContext,
  request: IdeaRequest,
  result: LookSearchResult,
  options: IdeaOptions,
): IdeaTag[] {
  const top = result.looks.slice(0, 40)
  if (top.length === 0) return []
  const weights = top.map((_, index) => 1 / (1 + index / 8))
  const total = weights.reduce((sum, weight) => sum + weight, 0)
  const share = (test: (look: LookPieces) => boolean) =>
    top.reduce((sum, look, index) => sum + (test(look.pieces) ? (weights[index] ?? 0) : 0), 0) /
    total
  const selected = new Set(options.tags)
  const chosenMoods = new Set(request.moods)
  const blocked = new Set(request.moods.flatMap((key) => IDEA_MOODS[key]?.conflicts ?? []))
  const when = request.season !== undefined || request.weather !== undefined
  const current = seasonOf(options.today)
  const byId = new Map<string, Item>(ctx.items.map((item) => [item.id, item]))

  const scored: { tag: IdeaTag; value: number }[] = []
  for (const tag of ideaTags(ctx, options.includeWishlist)) {
    if (selected.has(tag.id)) continue
    const [kind, key] = splitTag(tag.id) ?? []
    if (!kind || key === undefined) continue
    let value: number
    if (kind === 'occasion') {
      if (request.occasionChosen) continue
      const occasion = IDEA_OCCASIONS[key]
      if (!occasion) continue
      value =
        top.reduce(
          (sum, look, index) =>
            sum + dayFit(look.pieces, occasion.type, occasion.formality) * (weights[index] ?? 0),
          0,
        ) / total
    } else if (kind === 'season') {
      if (when) continue
      value =
        0.8 *
        (key === current ? 1 : 0.5) *
        share((look) =>
          allPieces(look).every((p) => {
            const seasons = byId.get(p.item.id)?.seasons ?? []
            return seasons.length === 0 || seasons.some((season) => season === key)
          }),
        )
    } else if (kind === 'weather') {
      continue
    } else {
      if (kind === 'mood' && (chosenMoods.has(key) || blocked.has(key))) continue
      const p = share((look) => answers(look, kind, key))
      if (p <= 0.02 || p >= 0.95) continue
      value = 1.6 * p ** 0.6 * (1 - p)
    }
    if (value > 0) scored.push({ tag, value })
  }

  scored.sort((a, b) => b.value - a.value || a.tag.label.localeCompare(b.tag.label))
  const caps: Partial<Record<IdeaTagKind, number>> = { occasion: 1, season: 1 }
  const perKind = new Map<IdeaTagKind, number>()
  const next: IdeaTag[] = []
  for (const strict of [true, false]) {
    for (const { tag } of scored) {
      if (next.length >= 5) break
      if (next.includes(tag)) continue
      const used = perKind.get(tag.kind) ?? 0
      if (strict && used >= (caps[tag.kind] ?? 2)) continue
      next.push(tag)
      perKind.set(tag.kind, used + 1)
    }
  }
  return next
}
