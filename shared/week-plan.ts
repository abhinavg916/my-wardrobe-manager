/**
 * The weekly stylist: one look a day, Monday to Sunday. Weekdays are everyday or street fits,
 * the weekend is a date night and a party.
 *
 * The brief, as a stylist and textile expert would put it for the owner's build: a rectangle
 * frame whose shoulders, waist and hips read about the same width, with some softness at the
 * midsection. Every look tries to
 *   - build the shoulder line (collars that stand, structure, boxy cuts, open layers; never a
 *     dropped shoulder seam),
 *   - keep the chest clean (fabrics with body, not thin clingy jersey on its own),
 *   - skim the waist (regular cuts with a little ease, no hard colour break or rigid waistband
 *     on show, hems that stop at the hip),
 *   - lengthen the leg (straight or regular legs, mid or high rise, trousers and shoes in one
 *     tone),
 * while staying comfortable for the season and relaxed rather than formal (resort, not office).
 * Measurements are deliberately not stored anywhere: the repository is public, so only these
 * rules live here.
 *
 * A look is scored on sixteen parameters (STYLE_PARAMETERS). Each contributes small signed
 * scores with a one-line reason, and the strongest reason per parameter is shown. The fabric
 * parameter reads the stylist's textile map in fabrics.ts: which cloths go together on top and
 * below, which layers sit over which tops, and what each cloth does on the owner's build. The week is
 * then assembled greedily with variety rules (a top once a week, bottoms twice and not on
 * consecutive days, shoes three times), relaxed step by step only when the closet is too small,
 * and every relaxation is reported.
 *
 * Everything is a pure function of the closet data: the plan recomputes whenever an item is
 * added or changed, and the same week, closet and seed always give the same plan. Wear logs only
 * count up to the Monday, so logging this week's wears doesn't reshuffle the week.
 */
import { addDays, daysBetween } from './dates.ts'
import { TEXTILE_TRAITS, bodyEffect, fabricPairing, layerPairing } from './fabrics.ts'
import type { GarmentProfile } from './garment.ts'
import { piece } from './garment.ts'
import type { Brand, CategoryGroup, Item, Outfit, Season, Weather } from './schema.ts'
import { blendSeason, seasonOf } from './seasons.ts'
import type { Gap, StylistContext } from './stylist.ts'
import {
  GROUP_NOUNS,
  buildAffinity,
  capitalise,
  isAccent,
  profileLookup,
  random,
  relatedOccasions,
  shoePairing,
} from './stylist.ts'

export const DAY_TYPES = ['everyday', 'street', 'date', 'party'] as const
export type DayType = (typeof DAY_TYPES)[number]

export const DAY_TYPE_LABELS: Record<DayType, string> = {
  everyday: 'Everyday',
  street: 'Street',
  date: 'Date night',
  party: 'Party',
}

export const STYLE_PARAMETERS = [
  'silhouette',
  'proportion',
  'fit',
  'fabric',
  'colour',
  'pattern',
  'neckline',
  'footwear',
  'formality',
  'occasion',
  'season',
  'category',
  'brand',
  'aesthetic',
  'rotation',
  'history',
] as const
export type StyleParameter = (typeof STYLE_PARAMETERS)[number]

export type LookReason = { parameter: StyleParameter; score: number; text: string }

export type PlannedLook = {
  /** Sorted item ids: identifies the combination. */
  key: string
  /** In wearing order: layer, top, bottom, shoes, then an accessory. */
  itemIds: string[]
  score: number
  /** The strongest reason per parameter, in STYLE_PARAMETERS order. */
  reasons: LookReason[]
  /** Variety rules this day had to bend, and why. */
  relaxed: string[]
  /** A saved outfit with exactly these pieces. */
  outfitId?: string
}

export type PlannedDay = {
  date: string
  type: DayType
  season: Season
  look?: PlannedLook
  /** Required slots with nothing available. */
  missing: CategoryGroup[]
}

export type WeekPlan = {
  weekStart: string
  days: PlannedDay[]
  /** Pieces the planner could choose from. */
  available: number
  gaps: Gap[]
}

export type PlanOptions = {
  /** The Monday, YYYY-MM-DD. */
  weekStart: string
  includeWishlist?: boolean
  seed?: number
  /** Overrides the calendar season for every day. */
  weather?: Weather
}

// ---------------------------------------------------------------------------------------------
// Day types

type DayStyle = {
  /** Occasion names (any case) that fit this kind of day; children count too. */
  occasions: readonly string[]
  /** Target dress level, 1 (gym) to 5 (formal). */
  formality: number
  evening: boolean
  /** 0..1: how well a piece fits the mood of the day. */
  vibe: (profile: GarmentProfile) => number
  /** Describes the pieces that set the mood. */
  mood: string
}

const DAY_STYLES: Record<DayType, DayStyle> = {
  everyday: {
    occasions: ['everyday', 'casual', 'smart casual', 'weekend', 'travel'],
    formality: 2.6,
    evening: false,
    vibe: (p) => 0.6 * p.resort + 0.4 * (p.patterned ? 0.4 : 1) * (1 - Math.max(0, p.street - 0.7)),
    mood: 'easy, clean everyday',
  },
  street: {
    occasions: ['casual', 'weekend', 'everyday', 'travel'],
    formality: 2.1,
    evening: false,
    vibe: (p) => 0.8 * p.street + 0.2 * p.resort,
    mood: 'street',
  },
  date: {
    occasions: ['date', 'evening out', 'smart casual'],
    formality: 3.2,
    evening: true,
    vibe: (p) => 0.7 * p.evening + 0.3 * p.resort,
    mood: 'date-night',
  },
  party: {
    occasions: ['party', 'evening out', 'date'],
    formality: 3.3,
    evening: true,
    vibe: (p) => 0.85 * p.evening + 0.15 * p.street,
    mood: 'party',
  },
}

const WEEKDAY_PATTERNS: readonly (readonly DayType[])[] = [
  ['everyday', 'street', 'everyday', 'street', 'street'],
  ['street', 'everyday', 'street', 'everyday', 'street'],
  ['everyday', 'everyday', 'street', 'everyday', 'street'],
]

export function weekDayTypes(seed: number): DayType[] {
  const weekdays = WEEKDAY_PATTERNS[seed % WEEKDAY_PATTERNS.length] ?? WEEKDAY_PATTERNS[0] ?? []
  return [
    ...weekdays,
    ...(seed % 2 === 0 ? (['date', 'party'] as const) : (['party', 'date'] as const)),
  ]
}

/** A stable seed for a week, so the plan doesn't change from one day to the next. */
export function seedForWeek(weekStart: string) {
  let hash = 0
  for (const char of weekStart) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return hash || 1
}

const WEATHER_SEASONS: Partial<Record<Weather, Season>> = {
  hot: 'summer',
  cold: 'winter',
  rainy: 'monsoon',
}

const DAY_PHRASES: Record<DayType, string> = {
  everyday: 'an everyday look',
  street: 'a street look',
  date: 'a date night',
  party: 'a party',
}

const WEEKDAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

// ---------------------------------------------------------------------------------------------
// Planning context

type Day = {
  date: string
  index: number
  type: DayType
  /** "Date night", "Office": shown in reasons. */
  label: string
  /** "a date night", "the office". */
  phrase: string
  style: DayStyle
  season: Season
  /** The neighbouring season, near a change. */
  blend?: Season
}

type Env = {
  ctx: StylistContext
  weekStart: string
  weather?: Weather
  includeWishlist: boolean
  profileOf: (item: Item) => GarmentProfile
  affinity: (a: string, b: string) => number
  lastWorn: Map<string, string>
  hasHistory: boolean
  /** Items added recently enough, and few enough at once, to count as new arrivals. */
  newArrivals: Set<string>
  brands: Map<string, Brand>
  dayOccasions: Record<DayType, Set<string>>
  occasionNames: Map<string, string>
  houseOnly: Set<string>
  fitnessOnly: Set<string>
  savedExact: Map<string, Outfit>
}

/** Ids of the named occasions (any case) and their children. */
function occasionIdsFor(ctx: StylistContext, names: readonly string[]) {
  const byName = new Map(ctx.occasions.map((occasion) => [occasion.name.toLowerCase(), occasion]))
  const ids = new Set<string>()
  for (const name of names) {
    const occasion = byName.get(name.toLowerCase())
    if (occasion) for (const id of relatedOccasions(occasion.id, ctx.occasions)) ids.add(id)
  }
  return ids
}

function buildEnv(ctx: StylistContext, options: PlanOptions): Env {
  const lastWorn = new Map<string, string>()
  for (const log of ctx.wearLogs) {
    if (log.date >= options.weekStart) continue
    for (const id of log.itemIds) {
      const previous = lastWorn.get(id)
      if (!previous || log.date > previous) lastWorn.set(id, log.date)
    }
  }
  const recent = ctx.items.filter((item) => {
    const days = daysBetween(item.createdAt.slice(0, 10), options.weekStart)
    return days >= 0 && days <= 21 && !lastWorn.has(item.id)
  })
  // A bulk import isn't a wave of new purchases; only a handful of recent additions count.
  const newArrivals = new Set(recent.length <= 8 ? recent.map((item) => item.id) : [])

  const idsFor = (names: readonly string[]) => occasionIdsFor(ctx, names)
  const dayOccasions = {
    everyday: idsFor(DAY_STYLES.everyday.occasions),
    street: idsFor(DAY_STYLES.street.occasions),
    date: idsFor(DAY_STYLES.date.occasions),
    party: idsFor(DAY_STYLES.party.occasions),
  }
  const house = idsFor(['home', 'sleep'])
  const fitness = idsFor(['fitness'])
  for (const occasion of ctx.occasions) {
    if (occasion.parentId && fitness.has(occasion.parentId)) fitness.add(occasion.id)
  }
  const houseOnly = new Set<string>()
  const fitnessOnly = new Set<string>()
  for (const item of ctx.items) {
    if (item.occasionIds.length === 0) continue
    if (item.occasionIds.every((id) => house.has(id))) houseOnly.add(item.id)
    else if (item.occasionIds.every((id) => fitness.has(id) || house.has(id)))
      fitnessOnly.add(item.id)
  }

  const savedExact = new Map<string, Outfit>()
  for (const outfit of ctx.outfits) savedExact.set([...outfit.itemIds].sort().join(','), outfit)

  return {
    ctx,
    weekStart: options.weekStart,
    weather: options.weather,
    includeWishlist: options.includeWishlist ?? false,
    profileOf: profileLookup(ctx.categories),
    affinity: buildAffinity(ctx.outfits, ctx.wearLogs),
    lastWorn,
    hasHistory: ctx.wearLogs.length > 0,
    newArrivals,
    brands: new Map(ctx.brands.map((brand) => [brand.id, brand])),
    dayOccasions,
    occasionNames: new Map(ctx.occasions.map((occasion) => [occasion.id, occasion.name])),
    houseOnly,
    fitnessOnly,
    savedExact,
  }
}

// ---------------------------------------------------------------------------------------------
// Which pieces can go into a day's look

type SeasonFit = 'in' | 'blend' | 'unknown'

function seasonFit(item: Item, day: Day): SeasonFit | undefined {
  if (item.seasons.length === 0) return 'unknown'
  if (item.seasons.includes(day.season)) return 'in'
  if (day.blend && item.seasons.includes(day.blend)) return 'blend'
  return undefined
}

function eligible(p: GarmentProfile, day: Day, env: Env): boolean {
  const item = p.item
  const available = item.status === 'active' || (env.includeWishlist && item.status === 'wishlist')
  if (!available || p.specialist) return false
  if (!['top', 'layer', 'bottom', 'shoes', 'accessory'].includes(p.slot)) return false
  if (env.houseOnly.has(item.id)) return false
  // Gym pieces stay in the gym, except graphic or plain tees on a street day.
  if (env.fitnessOnly.has(item.id) && !(p.slot === 'top' && day.type === 'street')) return false
  if (!seasonFit(item, day)) return false
  if (env.weather === 'hot' && p.warmth >= 0.8) return false
  if (env.weather === 'cold' && (p.bottom === 'shorts' || p.shoe === 'sandal')) return false
  if (env.weather === 'rainy' && p.texture === 'suede') return false
  if (day.style.evening) {
    if (p.bottom === 'shorts' || p.bottom === 'joggers' || p.shoe === 'sandal') return false
  }
  if (p.slot === 'accessory') {
    const noun = p.noun
    if (day.style.evening || !['cap', 'sunglasses'].includes(noun)) return false
  }
  return true
}

/** A quick single-piece score, used to keep the combination search small. */
function pieceScore(p: GarmentProfile, day: Day, env: Env, rand: () => number) {
  const item = p.item
  let score = day.style.vibe(p) * 1.2
  const wanted = env.dayOccasions[day.type]
  if (item.occasionIds.some((id) => wanted.has(id))) score += 0.5
  else if (item.occasionIds.length > 0) score -= 0.2
  if (env.fitnessOnly.has(item.id)) score -= 0.4
  score -= 0.5 * Math.max(0, Math.abs(p.formality - day.style.formality) - 0.6)
  if (p.slot === 'top' || p.slot === 'layer') {
    score += 0.25 * p.shoulder - 0.3 * p.cling
    score += 0.5 * (bodyEffect(p.fabric, 'upper')?.score ?? 0)
    if (item.fit === 'oversized') score -= 0.5
  }
  if (p.slot === 'bottom') {
    score += 0.5 * (bodyEffect(p.fabric, 'lower')?.score ?? 0)
    if (p.leg === 'straight' || p.leg === 'regular') score += 0.3
    if (p.leg === 'slim' || p.leg === 'wide') score -= 0.4
  }
  if (seasonFit(item, day) === 'blend') score -= 0.3
  score += rotationScore(item, env)
  if (item.status === 'wishlist') score -= 0.4
  return score + rand() * 0.5
}

function rotationScore(item: Item, env: Env) {
  if (item.status === 'wishlist') return 0
  const last = env.lastWorn.get(item.id)
  if (last) {
    const days = daysBetween(last, env.weekStart)
    if (days <= 2) return -0.5
    if (days <= 6) return -0.2
    if (days >= 21) return 0.2
    return 0
  }
  if (env.newArrivals.has(item.id)) return 0.35
  return env.hasHistory ? 0.2 : 0
}

// ---------------------------------------------------------------------------------------------
// Scoring a look

type Look = {
  layer?: GarmentProfile
  top: GarmentProfile
  bottom: GarmentProfile
  shoes: GarmentProfile
}

type Add = (parameter: StyleParameter, score: number, text: string) => void

const cap = capitalise

const clothOf = (p: GarmentProfile) => (p.fabric ? TEXTILE_TRAITS[p.fabric.textile] : undefined)
const clothNoun = (p: GarmentProfile) => clothOf(p)?.noun ?? p.noun
const breathOf = (p: GarmentProfile) => clothOf(p)?.breathability ?? p.breathable

const list = (words: readonly string[]) =>
  words.length <= 1 ? (words[0] ?? '') : `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`

function corePieces(look: Look) {
  return look.layer
    ? [look.layer, look.top, look.bottom, look.shoes]
    : [look.top, look.bottom, look.shoes]
}

function scoreSilhouette({ layer, top }: Look, add: Add) {
  if (layer) {
    const shirt = layer.slot === 'top'
    add(
      'silhouette',
      shirt ? 0.45 : 0.55 + 0.15 * Math.max(0, layer.shoulder - 1),
      shirt
        ? `${cap(piece(layer))} worn open over the tee frames the shoulders and draws a vertical line over the waist`
        : `${cap(piece(layer))} worn open frames the shoulders and draws a vertical line over the waist`,
    )
    if (layer.item.fit === 'oversized' || layer.item.fit === 'relaxed')
      add(
        'silhouette',
        -0.25,
        `${cap(piece(layer))} is cut loose; push the sleeves up so the shoulders still show`,
      )
  } else if (top.shoulder >= 0.6) {
    add(
      'silhouette',
      0.35 * top.shoulder,
      top.item.fit === 'boxy'
        ? `The boxy cut of ${piece(top)} squares the shoulders and skims the waist`
        : top.structured
          ? `${cap(piece(top))} has body, so it holds the shoulder and chest line`
          : `${cap(piece(top))} gives the shoulders some structure`,
    )
  }
  if (top.item.fit === 'relaxed' || top.item.fit === 'oversized')
    add(
      'silhouette',
      top.item.fit === 'oversized' ? -0.8 : -0.4,
      `${cap(piece(top))} drops the shoulder seam below the shoulder, which softens the shoulder line`,
    )
  if (top.cling >= 0.8)
    add(
      'silhouette',
      layer ? -0.15 * top.cling : -0.55 * top.cling,
      layer
        ? `The open layer covers how close ${piece(top)} sits`
        : `${cap(piece(top))} is thin and close: it shows the midsection instead of shaping it`,
    )
  if (top.bandedHem && !layer)
    add(
      'silhouette',
      -0.2,
      `The ribbed hem of ${piece(top)} can gather at the waist; let it sit loose at the hip`,
    )
  add('silhouette', 0, `${cap(piece(top))} keeps a plain, even line`)
}

function scoreProportion({ layer, top, bottom, shoes }: Look, add: Add) {
  if (top.topLength === 'cropped')
    add('proportion', 0.3, `${cap(piece(top))} sits short, so the legs look longer`)
  else if (top.topLength === 'long')
    add('proportion', -0.4, `${cap(piece(top))} runs long and shortens the leg`)
  else add('proportion', 0.2, `${cap(piece(top))} ends at the hip: a third top, two thirds leg`)
  if (bottom.rise === 'high')
    add('proportion', 0.35, `The high rise of ${piece(bottom)} lengthens the leg line`)
  else if (bottom.rise === 'low')
    add('proportion', -0.6, `The low rise of ${piece(bottom)} draws the eye to the midsection`)
  const toneGap = Math.abs(bottom.value - shoes.value)
  if (toneGap <= 0.12)
    add(
      'proportion',
      0.55,
      `${cap(piece(bottom))} and ${piece(shoes)} in one tone make one long leg line`,
    )
  else if (toneGap <= 0.25)
    add(
      'proportion',
      0.25,
      `${cap(piece(bottom))} and ${piece(shoes)} sit close in tone, so the leg reads long`,
    )
  else if (toneGap >= 0.6)
    add(
      'proportion',
      -0.25,
      `The contrast between ${piece(bottom)} and ${piece(shoes)} cuts the leg at the ankle`,
    )
  if (bottom.legLength === 'ankle') {
    if (shoes.shoe === 'boot' || shoes.shoe === 'chelsea')
      add('proportion', -0.25, `Ankle-length ${bottom.noun} leave a gap above boots`)
    else add('proportion', 0.2, `The ankle length shows off ${piece(shoes)}`)
  } else if (bottom.legLength === 'above-knee')
    add('proportion', 0.3, 'Shorts above the knee make the legs look longer')
  else if (bottom.legLength === 'knee')
    add('proportion', -0.1, 'Knee-length shorts cut the leg; keep the shoes low and light')
  if (layer && layer.slot === 'layer' && layer.topLength === 'long')
    add('proportion', -0.3, `${cap(piece(layer))} runs long and shortens the leg`)
}

const FIT_WORDS: Record<string, string> = {
  boxy: 'Boxy',
  regular: 'Regular-fit',
  straight: 'Straight-cut',
  relaxed: 'Relaxed',
  slim: 'Slim',
  oversized: 'Oversized',
}
const LEG_WORDS: Record<string, string> = {
  straight: 'straight-leg',
  regular: 'regular-fit',
  relaxed: 'relaxed',
  slim: 'slim',
  wide: 'wide',
}

function scoreFit({ layer, top, bottom }: Look, add: Add) {
  const fit = top.item.fit
  const topScore =
    fit === 'boxy'
      ? 0.45
      : fit === 'regular'
        ? 0.35
        : fit === 'straight'
          ? 0.3
          : fit === 'relaxed'
            ? -0.1
            : fit === 'slim'
              ? -0.6
              : fit === 'oversized'
                ? -0.7
                : 0
  const legScore =
    bottom.leg === 'straight'
      ? 0.45
      : bottom.leg === 'regular'
        ? 0.35
        : bottom.leg === 'relaxed'
          ? -0.05
          : bottom.leg === 'slim'
            ? -0.5
            : bottom.leg === 'wide'
              ? -0.6
              : 0
  if (fit === 'slim') add('fit', topScore, `A slim ${top.noun} clings at the waist`)
  else if (fit === 'oversized')
    add('fit', topScore, `An oversized ${top.noun} swamps the frame and hides the shoulders`)
  else if (topScore !== 0)
    add(
      'fit',
      topScore,
      `${FIT_WORDS[fit ?? ''] ?? 'Easy'} ${top.noun} over ${LEG_WORDS[bottom.leg ?? ''] ?? ''} ${bottom.noun}: skims the body without clinging`.replace(
        /\s+/g,
        ' ',
      ),
    )
  if (bottom.leg === 'slim')
    add('fit', legScore, `Slim ${bottom.noun} make the top half look heavier`)
  else if (bottom.leg === 'wide') add('fit', legScore, `Wide ${bottom.noun} shorten the leg`)
  else if (bottom.leg === 'relaxed')
    add('fit', legScore, `Relaxed ${bottom.noun} stay comfortable; the straight drop still helps`)
  else if (legScore !== 0)
    add(
      'fit',
      legScore,
      `${cap(LEG_WORDS[bottom.leg ?? ''] ?? '')} ${bottom.noun} keep a clean line`,
    )
  if (bottom.waistband === 'rigid' && top.cling >= 0.8 && !layer)
    add(
      'fit',
      -0.3,
      `A rigid waistband under a thin ${top.noun} shows the midsection; a layer or a looser top covers it`,
    )
  else if (bottom.waistband === 'elastic')
    add('fit', 0.1, `The elastic waist of ${piece(bottom)} keeps it comfortable all day`)
  if (layer && (layer.item.fit === 'slim' || layer.cling >= 1))
    add('fit', -0.3, `${cap(piece(layer))} is too close to wear open over a top`)
  add('fit', 0, `${cap(piece(top))} with ${piece(bottom)}`)
}

function scoreFabric(look: Look, add: Add) {
  const { layer, top, bottom } = look
  // The stylist's map: the top's cloth against the bottoms', and the layer's over the top's.
  const pairing = fabricPairing(top, bottom)
  if (pairing) add('fabric', pairing.score, pairing.text)
  if (layer) {
    const over = layerPairing(layer, top)
    if (over) add('fabric', over.score, over.text)
  }

  // What each cloth does on the owner's build. An open layer is what shows on top, so it speaks
  // for the upper body instead of the top under it.
  const upper = bodyEffect((layer ?? top).fabric, 'upper')
  if (upper) add('fabric', upper.score * (layer ? 0.5 : 0.6), upper.text)
  const lower = bodyEffect(bottom.fabric, 'lower')
  if (lower) add('fabric', lower.score * 0.6, lower.text)

  // Texture up top, smooth below, so the eye goes to the shoulders.
  const upTexture = Math.max(0, ...[layer, top].map((p) => (p ? (clothOf(p)?.texture ?? 0) : 0)))
  const downTexture = clothOf(bottom)?.texture ?? 0
  if (downTexture === 2 && upTexture < 2)
    add('fabric', -0.15, `Textured ${bottom.noun} draw the eye down: keep the texture up top`)
  else if (upTexture === 2 && downTexture === 0)
    add(
      'fabric',
      0.15,
      `Texture up top and smooth ${bottom.noun} below take the eye to the shoulders`,
    )

  // One shiny piece at most.
  const worn = layer ? [layer, top, bottom] : [top, bottom]
  const shiny = worn.filter((p) => (clothOf(p)?.sheen ?? 0) > 0)
  if (shiny.reduce((sum, p) => sum + (clothOf(p)?.sheen ?? 0), 0) >= 3)
    add('fabric', -0.5, `${cap(list(shiny.map((p) => piece(p))))} all shine: keep it to one`)

  // Several surfaces give a plain palette depth.
  const textures = [
    ...new Set(
      corePieces(look)
        .filter((p) => (clothOf(p)?.texture ?? 0) > 0)
        .map(clothNoun),
    ),
  ]
  if (textures.length >= 3) add('fabric', 0.15, `${cap(list(textures))} give the look depth`)
  add('fabric', 0, `${cap(clothNoun(top))} on top, ${clothNoun(bottom)} below`)
}

function scoreColour(look: Look, day: Day, add: Add) {
  const { layer, top, bottom, shoes } = look
  const pieces = corePieces(look)
  const accents = pieces.filter((p) => isAccent(p.family, p.group))
  const families = [...new Set(accents.map((p) => p.family))]
  if (accents.length === 0) add('colour', 0.5, 'All neutrals, so everything goes together')
  else if (families.length === 1 && accents.length === 1)
    add('colour', 0.65, `One accent colour (${families[0]}) on neutrals`)
  else if (families.length === 1) add('colour', 0.25, `A tonal ${families[0]} look`)
  else
    add(
      'colour',
      families.length >= 3 ? -1.8 : -0.8,
      `${cap(list(families.map(String)))} compete for attention`,
    )

  const toneGap = top.value - bottom.value
  const tonalLeg = Math.abs(bottom.value - shoes.value) <= 0.15
  if (toneGap >= 0.2)
    add(
      'colour',
      0.35,
      `A lighter ${top.noun} over deeper ${bottom.noun} lifts the eye to the shoulders`,
    )
  else if (toneGap <= -0.35)
    add(
      'colour',
      tonalLeg ? -0.15 : -0.5,
      `A dark ${top.noun} over light ${bottom.noun} pulls the eye down to the hips`,
    )
  if (Math.abs(toneGap) >= 0.55) {
    if (layer) add('colour', 0.2, `${cap(piece(layer))} bridges the light–dark break at the waist`)
    else add('colour', -0.3, 'A hard light–dark break at the waist cuts the body at its widest')
  }
  if (layer && layer.value <= top.value - 0.25)
    add(
      'colour',
      0.35,
      `A darker ${layer.noun} open over a lighter ${top.noun} makes a slimming vertical column`,
    )
  if (day.style.evening) {
    const mean = pieces.reduce((sum, p) => sum + p.value, 0) / pieces.length
    if (mean <= 0.35) add('colour', 0.35, 'A deep, dark palette for the evening')
    else if (mean >= 0.7) add('colour', -0.2, 'Very light for a night out')
  }
  const toned = pieces.filter((p) => p.tone !== 'neutral')
  if (toned.length >= 2 && toned.every((p) => p.tone === 'warm'))
    add('colour', 0.15, 'A warm, earthy palette')
  if (bottom.family === 'black' && shoes.family === 'brown')
    add('colour', -0.3, `Brown ${shoes.noun} under black ${bottom.noun} break the line`)
}

function scorePattern(look: Look, add: Add) {
  const { layer, top, bottom } = look
  const worn = layer ? [layer, top, bottom] : [top, bottom]
  const patterned = worn.filter((p) => p.patterned)
  const [first, second] = patterned
  if (first && second)
    add('pattern', -1.1, `${cap(piece(first))} and ${piece(second)} are both patterned and compete`)
  for (const p of layer ? [layer, top] : [top]) {
    if (p.stripes === 'vertical')
      add('pattern', 0.35, `Vertical stripes on ${piece(p)} lengthen the torso`)
  }
  if (top.stripes === 'horizontal') {
    if (layer)
      add('pattern', 0.1, 'Horizontal stripes show only at the chest, under the open layer')
    else add('pattern', -0.4, `Horizontal stripes across ${piece(top)} widen the midsection`)
  }
  if (bottom.patterned) add('pattern', -0.25, `Patterned ${bottom.noun} draw the eye down`)
  const textured = worn.find((p) => p.textured)
  if (patterned.length === 0 && textured)
    add('pattern', 0.2, `${cap(piece(textured))} adds texture without a print`)
  else if (patterned.length === 0) add('pattern', 0.1, 'All solid: clean and calm')
  else if (first && patterned.length === 1)
    add('pattern', 0.15, `One pattern, on ${piece(first)}, against solids`)
}

function scoreNeckline({ layer, top }: Look, add: Add) {
  switch (top.neckline) {
    case 'camp-collar':
      return add(
        'neckline',
        0.45,
        `The camp collar of ${piece(top)} opens across the collarbones and widens the chest`,
      )
    case 'open-collar':
      return add('neckline', 0.4, `The open collar of ${piece(top)} widens the neckline`)
    case 'collar':
      return add('neckline', 0.35, `The collar of ${piece(top)} stands up and frames the shoulders`)
    case 'v-neck':
      return add('neckline', 0.4, 'The V-neck lengthens the torso and opens the chest')
    case 'henley':
      return add('neckline', 0.35, 'The henley placket draws a vertical line down the chest')
    case 'zip':
      return add('neckline', 0.35, 'The zip collar frames the face; wear it half open for a V')
    case 'band':
      return add('neckline', 0.2, 'The band collar keeps a clean vertical line')
    default:
      return layer
        ? add('neckline', 0.15, `The crew neck is a clean base under ${piece(layer)}`)
        : add('neckline', -0.3, 'A plain crew neck on its own does little for the shoulders')
  }
}

function scoreFootwear({ bottom, shoes }: Look, add: Add) {
  const pairing = shoePairing(shoes, bottom)
  if (pairing) add('footwear', pairing.score, pairing.text)
  else add('footwear', 0, `${cap(piece(shoes))} with ${piece(bottom)}`)
}

function scoreFormality(look: Look, day: Day, add: Add) {
  const pieces = corePieces(look)
  const sorted = [...pieces].sort((a, b) => a.formality - b.formality)
  const low = sorted[0]
  const high = sorted.at(-1)
  if (!low || !high) return
  const spread = high.formality - low.formality
  if (spread <= 1) add('formality', 0.25, 'Every piece sits at the same dress level')
  else if (spread > 1.75)
    add(
      'formality',
      -0.35 * (spread - 1.75),
      `${cap(piece(low))} is much more casual than ${piece(high)}`,
    )
  const mean = pieces.reduce((sum, p) => sum + p.formality, 0) / pieces.length
  const gap = mean - day.style.formality
  if (Math.abs(gap) > 0.5)
    add(
      'formality',
      -0.6 * (Math.abs(gap) - 0.5),
      `A notch ${gap > 0 ? 'too dressy' : 'too casual'} for ${day.phrase}`,
    )
  else add('formality', 0.2, `The right dress level for ${day.phrase}`)
}

function scoreOccasion(look: Look, day: Day, env: Env, add: Add) {
  const pieces = corePieces(look)
  const wanted = env.dayOccasions[day.type]
  const tagged = pieces.filter((p) => p.item.occasionIds.length > 0)
  const matching = tagged.filter((p) => p.item.occasionIds.some((id) => wanted.has(id)))
  if (tagged.length > 0) {
    const names = [
      ...new Set(
        matching.flatMap((p) =>
          p.item.occasionIds.filter((id) => wanted.has(id)).map((id) => env.occasionNames.get(id)),
        ),
      ),
    ]
      .filter((name): name is string => Boolean(name))
      .slice(0, 2)
    const share = matching.length / tagged.length
    add(
      'occasion',
      share * 0.8 - (tagged.length - matching.length) * 0.1,
      matching.length === 0
        ? `None of the pieces are tagged for ${day.phrase}`
        : `${matching.length === tagged.length ? 'Every tagged piece suits' : `${matching.length} of ${tagged.length} tagged pieces suit`} ${list(names)}`,
    )
  }
  const gym = pieces.filter((p) => env.fitnessOnly.has(p.item.id))
  for (const p of gym)
    add(
      'occasion',
      -0.3,
      `${cap(piece(p))} is tagged for the gym; it works off duty on a street day`,
    )
  const vibe = pieces.map((p) => ({ p, v: day.style.vibe(p) }))
  const mean = vibe.reduce((sum, entry) => sum + entry.v, 0) / vibe.length
  const leaders = vibe
    .filter((entry) => entry.v >= 0.55)
    .sort((a, b) => b.v - a.v)
    .slice(0, 2)
    .map((entry) => piece(entry.p))
  add(
    'occasion',
    (mean - 0.45) * 1.4,
    leaders.length > 0
      ? `${cap(list(leaders))} set the ${day.style.mood} mood`
      : `Quiet for ${day.phrase}`,
  )
}

function scoreSeason(look: Look, day: Day, env: Env, add: Add) {
  const pieces = corePieces(look)
  const label = env.weather
    ? `${env.weather} weather`
    : day.blend
      ? `${day.season} (${day.blend} next door)`
      : day.season
  let blended = 0
  for (const p of pieces) {
    if (seasonFit(p.item, day) !== 'blend' || !day.blend) continue
    blended++
    add(
      'season',
      -0.35,
      `${cap(piece(p))} is ${day.blend === 'autumn' ? 'an' : 'a'} ${day.blend} piece; fine this close to ${day.season}`,
    )
  }
  if (blended === 0) add('season', 0.3, `Every piece suits ${label}`)

  // Comfort: the cloth has to suit the heat or the cold.
  const season = env.weather ? (WEATHER_SEASONS[env.weather] ?? day.season) : day.season
  const { layer, top, bottom } = look
  const worn = layer ? [layer, top, bottom] : [top, bottom]
  if (season === 'summer' || season === 'monsoon') {
    const breath = worn.reduce((sum, p) => sum + breathOf(p), 0) / worn.length
    const airy = [...new Set(worn.filter((p) => breathOf(p) >= 0.7).map(clothNoun))]
    if (breath >= 0.65 && airy.length > 0)
      add(
        'season',
        0.45,
        `${cap(list(airy))} ${airy.length === 1 ? 'breathes' : 'breathe'} in the ${season} heat`,
      )
    else if (breath <= 0.42) add('season', -0.5, `Heavy fabrics for the ${season} heat`)
    if (season === 'monsoon' && bottom.value >= 0.85)
      add('season', -0.35, `Light ${bottom.noun} pick up monsoon splashes`)
  }
  if (season === 'winter') {
    const warmest = [layer, top]
      .filter((p) => p !== undefined)
      .sort((a, b) => b.warmth - a.warmth)[0]
    if (warmest && warmest.warmth >= 0.6)
      add('season', 0.4, `${cap(piece(warmest))} keeps winter evenings warm`)
    else if (!layer)
      add('season', -0.45, `Only a light ${top.noun} for winter: carry a layer for the evening`)
  }

  if (env.weather) {
    const weather = env.weather
    const tagged = pieces.filter((p) => p.item.weather.includes(weather)).length
    if (tagged > 0)
      add('season', 0.1 * tagged, `${tagged} pieces are tagged for ${weather} weather`)
  }
}

function scoreCategory(look: Look, day: Day, add: Add) {
  const { layer, top, bottom, shoes } = look
  const parts = `${top.noun}, ${bottom.noun} and ${shoes.noun}`
  if (layer && layer.slot === 'top')
    add('category', 0.25, `An open ${layer.noun} over a ${parts}: an easy resort layer`)
  else if (layer) {
    const cool = day.season === 'winter' || day.season === 'autumn' || day.season === 'spring'
    add(
      'category',
      cool ? 0.3 : 0,
      `${cap(layer.noun)} over a ${parts}${cool ? ', layered for the season' : ''}`,
    )
  } else add('category', 0, cap(`A ${parts}`))
}

function scoreBrand(look: Look, day: Day, env: Env, add: Add) {
  const pieces = corePieces(look)
  const keywords = day.style.evening
    ? ['party', 'night', 'evening']
    : day.type === 'street'
      ? ['street', 'informal', 'outdoor', 'casual']
      : ['casual', 'informal', 'basics', 'everyday', 'travel']
  for (const p of pieces) {
    const brand = p.item.brandId ? env.brands.get(p.item.brandId) : undefined
    if (!brand) continue
    const strength = brand.knownFor.find((entry) => {
      const text = `${entry.segment} ${entry.specialty ?? ''}`.toLowerCase()
      return (
        keywords.some((word) => text.includes(word)) ||
        (p.slot === 'shoes' && text.includes('footwear'))
      )
    })
    if (strength)
      add(
        'brand',
        0.15,
        `${brand.name} is known for ${strength.segment.toLowerCase()}${strength.specialty ? ` (${strength.specialty.toLowerCase()})` : ''}`,
      )
  }
  if (day.style.evening) {
    const premium = pieces.filter((p) => p.item.tier === 'premium').length
    const plain = pieces.filter((p) => p.item.tier === 'plain').length
    if (premium > 0) add('brand', 0.15 * premium, 'Premium pieces for the weekend')
    if (plain > 0) add('brand', -0.1 * plain, 'Basics are better kept for weekdays')
  }
  const names = [
    ...new Set(
      pieces.flatMap((p) => {
        const brand = p.item.brandId ? env.brands.get(p.item.brandId) : undefined
        return brand ? [brand.name] : []
      }),
    ),
  ]
  add('brand', 0, names.length > 0 ? list(names) : 'Unbranded pieces')
}

function scoreAesthetic(look: Look, day: Day, add: Add) {
  const pieces = corePieces(look)
  const mean = pieces.reduce((sum, p) => sum + p.resort, 0) / pieces.length
  const weight = day.type === 'party' ? 0.4 : 0.8
  const resortiest = [...pieces].sort((a, b) => b.resort - a.resort)[0]
  if (mean >= 0.55 && resortiest)
    add('aesthetic', (mean - 0.4) * weight, `A relaxed resort feel, led by ${piece(resortiest)}`)
  else if (mean <= 0.3) add('aesthetic', (mean - 0.4) * weight, 'Leans city rather than resort')
  else add('aesthetic', (mean - 0.4) * weight, 'Relaxed without looking sloppy')
}

function scoreRotation(look: Look, env: Env, add: Add) {
  for (const p of corePieces(look)) {
    const item = p.item
    if (item.status === 'wishlist') continue
    const last = env.lastWorn.get(item.id)
    if (last) {
      const days = daysBetween(last, env.weekStart)
      if (days <= 2) add('rotation', -0.5, `${cap(piece(p))} was worn just before the week`)
      else if (days <= 6) add('rotation', -0.2, `${cap(piece(p))} was worn last week`)
      else if (days >= 21) add('rotation', 0.2, `${cap(piece(p))} hasn't been out in ${days} days`)
    } else if (env.newArrivals.has(item.id))
      add('rotation', 0.35, `New in the closet: ${piece(p)}'s first outing`)
    else if (env.hasHistory) add('rotation', 0.2, `Gives ${piece(p)} its first wear`)
  }
  const wishlist = corePieces(look).filter((p) => p.item.status === 'wishlist').length
  if (wishlist > 0)
    add(
      'rotation',
      -0.35 * wishlist,
      `${wishlist} ${wishlist === 1 ? 'piece is' : 'pieces are'} still on the wishlist`,
    )
}

function scoreHistory(look: Look, env: Env, add: Add) {
  const pieces = corePieces(look)
  const ids = pieces.map((p) => p.item.id)
  const saved = env.ctx.outfits.find((outfit) => ids.every((id) => outfit.itemIds.includes(id)))
  if (saved) {
    const rating = saved.rating ?? 3
    add(
      'history',
      0.4 + (rating - 3) * 0.15,
      `${saved.itemIds.length === ids.length ? 'Same pieces as' : 'Part of'} your saved outfit “${saved.name ?? 'Untitled outfit'}”`,
    )
    return
  }
  let best: { a: GarmentProfile; b: GarmentProfile; weight: number } | undefined
  let total = 0
  for (let i = 0; i < pieces.length; i++) {
    for (let j = i + 1; j < pieces.length; j++) {
      const a = pieces[i]
      const b = pieces[j]
      if (!a || !b) continue
      const weight = env.affinity(a.item.id, b.item.id)
      total += weight
      if (weight > (best?.weight ?? 0)) best = { a, b, weight }
    }
  }
  if (best)
    add(
      'history',
      Math.min(total, 3) * 0.3,
      `You've put ${piece(best.a)} with ${piece(best.b)} before`,
    )
}

type Scored = { look: Look; score: number; notes: LookReason[] }

function scoreLook(look: Look, day: Day, env: Env, noise: number): Scored {
  const notes: LookReason[] = []
  const add: Add = (parameter, score, text) => notes.push({ parameter, score, text })
  scoreSilhouette(look, add)
  scoreProportion(look, add)
  scoreFit(look, add)
  scoreFabric(look, add)
  scoreColour(look, day, add)
  scorePattern(look, add)
  scoreNeckline(look, add)
  scoreFootwear(look, add)
  scoreFormality(look, day, add)
  scoreOccasion(look, day, env, add)
  scoreSeason(look, day, env, add)
  scoreCategory(look, day, add)
  scoreBrand(look, day, env, add)
  scoreAesthetic(look, day, add)
  scoreRotation(look, env, add)
  scoreHistory(look, env, add)
  const score = notes.reduce((sum, note) => sum + note.score, 0) + noise
  return { look, score, notes }
}

/** One reason per parameter: the strongest in the direction of that parameter's total. */
function summarise(notes: readonly LookReason[]): LookReason[] {
  const reasons: LookReason[] = []
  for (const parameter of STYLE_PARAMETERS) {
    const own = notes.filter((note) => note.parameter === parameter)
    if (own.length === 0) continue
    const total = own.reduce((sum, note) => sum + note.score, 0)
    const pick =
      total < -0.05
        ? own.reduce((worst, note) => (note.score < worst.score ? note : worst))
        : own.reduce((best, note) => (note.score > best.score ? note : best))
    reasons.push({ parameter, score: Math.round(total * 100) / 100, text: pick.text })
  }
  return reasons
}

// ---------------------------------------------------------------------------------------------
// Building the week

const TOPS = 10
const BOTTOMS = 8
const SHOES = 6
const LAYERS = 4
const OPEN_SHIRTS = 3

type DayOptions = {
  day: Day
  /** Every piece that could go into this day's look. */
  pool: string[]
  ranked: Scored[]
  missing: CategoryGroup[]
  counts: Record<RuleSlot, number>
  accessories: { profile: GarmentProfile; score: number }[]
}

/** Extra rules for one-off searches (the outfit generator); the weekly plan uses none. */
type SearchHooks = {
  /** Added to a piece's quick score, to pull wanted pieces into the candidate pools. */
  boost?: (profile: GarmentProfile) => number
  /** Extra reasons for a whole look; undefined drops the look. */
  judge?: (look: Look) => readonly LookReason[] | undefined
}

function rankDay(
  day: Day,
  env: Env,
  rand: () => number,
  exclude: ReadonlySet<string> = new Set(),
  hooks: SearchHooks = {},
): DayOptions {
  const pool = env.ctx.items
    .map((item) => env.profileOf(item))
    .filter((p) => eligible(p, day, env))
    .map((p) => ({ p, score: pieceScore(p, day, env, rand) + (hooks.boost?.(p) ?? 0) }))
    .sort((a, b) => b.score - a.score)
  // Skip excluded pieces, unless that would leave the slot empty.
  const bySlot = (slot: GarmentProfile['slot']) => {
    const all = pool.filter((entry) => entry.p.slot === slot)
    const kept = all.filter((entry) => !exclude.has(entry.p.item.id))
    return kept.length > 0 ? kept : all
  }
  const tops = bySlot('top')
  const bottoms = bySlot('bottom')
  const shoes = bySlot('shoes')
  const counts = {
    top: tops.length,
    bottom: bottoms.length,
    shoes: shoes.length,
    layer: bySlot('layer').length,
  }
  const missing: CategoryGroup[] = []
  if (tops.length === 0) missing.push('tops')
  if (bottoms.length === 0) missing.push('bottoms')
  if (shoes.length === 0) missing.push('footwear')
  const accessories = bySlot('accessory').map((entry) => ({ profile: entry.p, score: entry.score }))
  const ids = pool.map((entry) => entry.p.item.id)
  if (missing.length > 0) return { day, pool: ids, ranked: [], missing, counts, accessories }

  const topPicks = tops.slice(0, TOPS).map((entry) => entry.p)
  const layers: (GarmentProfile | undefined)[] = [
    undefined,
    ...bySlot('layer')
      .slice(0, LAYERS)
      .map((entry) => entry.p),
  ]
  // Shirts can also be worn open over a tee.
  const openShirts = tops
    .filter((entry) => entry.p.noun === 'shirt')
    .slice(0, OPEN_SHIRTS)
    .map((entry) => entry.p)
  const ranked: Scored[] = []
  const consider = (look: Look) => {
    const extra = hooks.judge ? hooks.judge(look) : []
    if (!extra) return
    const scored = scoreLook(look, day, env, rand() * 0.6)
    for (const note of extra) {
      scored.notes.push(note)
      scored.score += note.score
    }
    ranked.push(scored)
  }
  for (const bottom of bottoms.slice(0, BOTTOMS).map((entry) => entry.p)) {
    for (const shoe of shoes.slice(0, SHOES).map((entry) => entry.p)) {
      for (const top of topPicks) {
        for (const layer of layers) consider({ layer, top, bottom, shoes: shoe })
        if (top.noun !== 'tee') continue
        for (const shirt of openShirts) {
          if (shirt.item.id === top.item.id) continue
          consider({ layer: shirt, top, bottom, shoes: shoe })
        }
      }
    }
  }
  ranked.sort((a, b) => b.score - a.score)
  return { day, pool: ids, ranked, missing, counts, accessories }
}

type RuleSlot = 'top' | 'bottom' | 'shoes' | 'layer'
type SlotRule = { max: number; apart: boolean }

/** Variety rules per slot, strictest first. A day bends only the slot that's actually short. */
const RULES: Record<RuleSlot, readonly SlotRule[]> = {
  top: [
    { max: 1, apart: true },
    { max: 2, apart: true },
    { max: 3, apart: false },
    { max: 7, apart: false },
  ],
  bottom: [
    { max: 2, apart: true },
    { max: 3, apart: false },
    { max: 4, apart: false },
    { max: 7, apart: false },
  ],
  shoes: [
    { max: 3, apart: false },
    { max: 4, apart: false },
    { max: 7, apart: false },
  ],
  layer: [
    { max: 3, apart: false },
    { max: 4, apart: false },
    { max: 7, apart: false },
  ],
}
/** Core pieces a look must change from every other look of the week. */
const DIFF_RULES = [2, 1, 0] as const

type Levels = Record<RuleSlot | 'diff', number>
const STRICT: Levels = { top: 0, bottom: 0, shoes: 0, layer: 0, diff: 0 }
const RELAX_ORDER: readonly (RuleSlot | 'diff')[] = ['bottom', 'top', 'shoes', 'layer', 'diff']
const maxLevel = (slot: RuleSlot | 'diff') =>
  slot === 'diff' ? DIFF_RULES.length - 1 : RULES[slot].length - 1

type Pick = { index: number; scored: Scored; levels: Levels; ids: readonly string[] }

const uses = (pick: Pick) => pick.ids

/** Shirts worn open count as tops: they can't be a layer one day and a top the next. */
const ruleSlot = (p: GarmentProfile): RuleSlot =>
  p.slot === 'layer'
    ? 'layer'
    : p.slot === 'bottom'
      ? 'bottom'
      : p.slot === 'shoes'
        ? 'shoes'
        : 'top'

function allowed(
  p: GarmentProfile,
  index: number,
  picks: readonly Pick[],
  levels: Levels,
): boolean {
  const slot = ruleSlot(p)
  const rule = RULES[slot][levels[slot]]
  if (!rule) return true
  const days = picks.filter((pick) => uses(pick).includes(p.item.id))
  if (days.length + 1 > rule.max) return false
  return !rule.apart || days.every((pick) => Math.abs(pick.index - index) > 1)
}

function fits(scored: Scored, index: number, picks: readonly Pick[], levels: Levels) {
  const pieces = corePieces(scored.look)
  if (!pieces.every((p) => allowed(p, index, picks, levels))) return false
  const ids = pieces.map((p) => p.item.id)
  const minDiff = DIFF_RULES[levels.diff] ?? 0
  for (const pick of picks) {
    const other = uses(pick)
    const differing = ids.filter((id) => !other.includes(id)).length
    if (differing < minDiff) return false
    if (minDiff > 0 && Math.abs(pick.index - index) === 1 && differing === 0) return false
  }
  return true
}

/** Pieces already used up under these rules, so a fresh ranking can look past them. */
function blockedIds(index: number, picks: readonly Pick[], levels: Levels) {
  const blocked = new Set<string>()
  for (const pick of picks) {
    for (const p of corePieces(pick.scored.look)) {
      if (!allowed(p, index, picks, levels)) blocked.add(p.item.id)
    }
  }
  return blocked
}

/** Small nudges for variety between neighbouring days. */
function rhythmPenalty(scored: Scored, index: number, picks: readonly Pick[]) {
  let penalty = 0
  for (const pick of picks) {
    if (Math.abs(pick.index - index) !== 1) continue
    const other = pick.scored.look
    if (other.top.family && other.top.family === scored.look.top.family) penalty += 0.4
    if (other.shoes.item.id === scored.look.shoes.item.id) penalty += 0.3
    if (other.bottom.item.id === scored.look.bottom.item.id) penalty += 0.3
  }
  return penalty
}

function bestFit(
  lists: readonly (readonly Scored[])[],
  index: number,
  picks: readonly Pick[],
  levels: Levels,
): Scored | undefined {
  let best: { scored: Scored; value: number } | undefined
  for (const ranked of lists) {
    let seen = 0
    for (const scored of ranked) {
      if (!fits(scored, index, picks, levels)) continue
      const value = scored.score - rhythmPenalty(scored, index, picks)
      if (!best || value > best.value) best = { scored, value }
      if (++seen >= 40) break
    }
  }
  return best?.scored
}

type Rerank = (index: number, exclude: ReadonlySet<string>) => DayOptions

function assemble(order: readonly number[], options: readonly DayOptions[], rerank: Rerank) {
  const picks: Pick[] = []
  for (const index of order) {
    const option = options[index]
    if (!option || option.ranked.length === 0) continue
    const lists: Scored[][] = [option.ranked]
    let levels = { ...STRICT }
    let choice = bestFit(lists, index, picks, levels)
    if (!choice) {
      // The day's favourites may be used up: look again past them before bending any rule.
      const fresh = rerank(index, blockedIds(index, picks, STRICT))
      if (fresh.ranked.length > 0) lists.push(fresh.ranked)
      choice = bestFit(lists, index, picks, levels)
    }
    // Bend as little as possible: one slot at a time, one step at a time, before bending several.
    while (!choice) {
      search: for (let step = 1; step <= 3; step++) {
        for (const slot of RELAX_ORDER) {
          if (levels[slot] + step > maxLevel(slot)) continue
          const trial = { ...levels, [slot]: levels[slot] + step }
          choice = bestFit(lists, index, picks, trial)
          if (choice) {
            levels = trial
            break search
          }
        }
      }
      if (choice) break
      const next = { ...levels }
      for (const slot of RELAX_ORDER) next[slot] = Math.min(levels[slot] + 1, maxLevel(slot))
      if (RELAX_ORDER.every((slot) => next[slot] === levels[slot])) break
      levels = next
      choice = bestFit(lists, index, picks, levels)
    }
    if (choice)
      picks.push({
        index,
        scored: choice,
        levels,
        ids: corePieces(choice.look).map((p) => p.item.id),
      })
  }
  const bent = (levels: Levels) => RELAX_ORDER.reduce((sum, slot) => sum + levels[slot], 0)
  const total = picks.reduce((sum, pick) => sum + pick.scored.score - bent(pick.levels) * 1.5, 0)
  return { picks, total }
}

type Relaxation = { slot: CategoryGroup; text: string }

const SLOT_GROUPS: Record<RuleSlot, CategoryGroup> = {
  top: 'tops',
  bottom: 'bottoms',
  shoes: 'footwear',
  layer: 'outerwear',
}

const countOf = (count: number, slot: RuleSlot) => {
  const [one, many] = {
    top: ['top', 'tops'],
    bottom: ['pair of bottoms', 'pairs of bottoms'],
    shoes: ['pair of shoes', 'pairs of shoes'],
    layer: ['layer', 'layers'],
  }[slot]
  return `${count} ${count === 1 ? one : many}`
}

function relaxations(
  pick: Pick,
  picks: readonly Pick[],
  option: DayOptions,
  env: Env,
): Relaxation[] {
  const notes: Relaxation[] = []
  const others = picks.filter((other) => other !== pick)
  const scope = env.includeWishlist ? '' : ' you own'
  const season = env.weather ? `${env.weather} weather` : option.day.season
  for (const p of corePieces(pick.scored.look)) {
    const slot = ruleSlot(p)
    if (pick.levels[slot] === 0 || allowed(p, pick.index, others, STRICT)) continue
    const days = others
      .filter((other) => uses(other).includes(p.item.id))
      .map((other) => other.index)
      .sort((a, b) => a - b)
      .map((index) => WEEKDAY_NAMES[index])
      .join(', ')
    const count = option.counts[slot]
    notes.push({
      slot: SLOT_GROUPS[slot],
      text: `Repeats ${piece(p)} (also ${days}): only ${countOf(count, slot)}${scope} ${count === 1 ? 'suits' : 'suit'} ${season}`,
    })
  }
  if (notes.length === 0 && pick.levels.diff > 0)
    notes.push({
      slot: 'tops',
      text: `Close to another look this week: the closet is small for ${season}`,
    })
  return notes
}

function weekGaps(
  days: readonly PlannedDay[],
  options: readonly DayOptions[],
  relaxed: ReadonlyMap<number, Relaxation[]>,
  env: Env,
): Gap[] {
  const short = new Map<
    string,
    { slot: CategoryGroup; season: Season; dates: string[]; count: number }
  >()
  options.forEach((option, index) => {
    if (!days[index]) return
    const slots: CategoryGroup[] = [
      ...option.missing,
      ...(relaxed.get(index) ?? []).map((note) => note.slot),
    ]
    for (const slot of new Set(slots)) {
      const key = `${slot}:${option.day.season}`
      const entry = short.get(key) ?? {
        slot,
        season: option.day.season,
        dates: [],
        count:
          slot === 'tops'
            ? option.counts.top
            : slot === 'bottoms'
              ? option.counts.bottom
              : slot === 'outerwear'
                ? option.counts.layer
                : option.counts.shoes,
      }
      entry.dates.push(option.day.date)
      short.set(key, entry)
    }
  })
  const slotOf: Partial<Record<CategoryGroup, GarmentProfile['slot']>> = {
    tops: 'top',
    bottoms: 'bottom',
    footwear: 'shoes',
    outerwear: 'layer',
  }
  const gaps: Gap[] = []
  for (const [key, entry] of short) {
    const wanted = slotOf[entry.slot]
    const fillers = env.includeWishlist
      ? []
      : env.ctx.items
          .filter((item) => item.status === 'wishlist')
          .map((item) => env.profileOf(item))
          .filter(
            (p) =>
              p.slot === wanted &&
              !p.specialist &&
              (p.item.seasons.length === 0 || p.item.seasons.includes(entry.season)),
          )
          .map((p) => p.item.id)
    const noun = GROUP_NOUNS[entry.slot]
    const scope = env.includeWishlist ? '' : ' you own'
    const days = entry.dates
      .map((date) => WEEKDAY_NAMES[daysBetween(env.weekStart, date)])
      .join(', ')
    gaps.push({
      id: `week:${key}`,
      kind: 'week',
      title:
        entry.count === 0
          ? `No ${noun}${scope} for ${entry.season}`
          : `Only ${entry.count} ${entry.count === 1 ? noun.replace(/s$/, '') : noun}${scope} for ${entry.season}`,
      detail:
        fillers.length > 0
          ? `${days} had to repeat or go without. ${fillers.length} wishlist ${noun} would fill it.`
          : `${days} had to repeat or go without. Add ${noun} for ${entry.season}.`,
      itemIds: fillers,
    })
  }
  return gaps
}

export function planWeek(ctx: StylistContext, options: PlanOptions): WeekPlan {
  const env = buildEnv(ctx, options)
  const seed = options.seed ?? seedForWeek(options.weekStart)
  const types = weekDayTypes(seed)
  const rand = random(seed)
  const days: Day[] = types.map((type, index) => {
    const date = addDays(options.weekStart, index)
    const weatherSeason = options.weather ? WEATHER_SEASONS[options.weather] : undefined
    return {
      date,
      index,
      type,
      label: DAY_TYPE_LABELS[type],
      phrase: DAY_PHRASES[type],
      style: DAY_STYLES[type],
      season: weatherSeason ?? seasonOf(date),
      blend: weatherSeason ? undefined : blendSeason(date),
    }
  })
  const dayOptions = days.map((day) => rankDay(day, env, rand))

  // Greedy assembly depends on order: try the weekend first and the calendar order, keep the
  // better week (fewer relaxed rules, higher scores).
  const weekendFirst = [5, 6, 0, 1, 2, 3, 4]
  const calendar = [0, 1, 2, 3, 4, 5, 6]
  const rerank: Rerank = (index, exclude) => {
    const day = days[index]
    if (!day) throw new Error(`No day ${index}`)
    return rankDay(day, env, rand, exclude)
  }
  const attempts = [
    assemble(weekendFirst, dayOptions, rerank),
    assemble(calendar, dayOptions, rerank),
  ]
  const best = attempts.reduce((a, b) => (b.total > a.total ? b : a))

  const relaxed = new Map<number, Relaxation[]>()
  const planned: PlannedDay[] = days.map((day, index) => {
    const option = dayOptions[index]
    const pick = best.picks.find((entry) => entry.index === index)
    if (!option || !pick) {
      return { date: day.date, type: day.type, season: day.season, missing: option?.missing ?? [] }
    }
    const { look } = pick.scored
    const itemIds = corePieces(look).map((p) => p.item.id)
    const reasons = summarise(pick.scored.notes)
    const accessory = option.accessories.find(
      (entry) =>
        (day.type === 'street' && entry.profile.noun === 'cap') ||
        entry.profile.noun === 'sunglasses',
    )
    if (accessory && !day.style.evening) {
      itemIds.push(accessory.profile.item.id)
      const category = reasons.find((reason) => reason.parameter === 'category')
      if (category) category.text = `${category.text}, finished with ${piece(accessory.profile)}`
    }
    const key = [...itemIds].sort().join(',')
    const bent = relaxations(pick, best.picks, option, env)
    relaxed.set(index, bent)
    return {
      date: day.date,
      type: day.type,
      season: day.season,
      missing: [],
      look: {
        key,
        itemIds,
        score: Math.round(pick.scored.score * 100) / 100,
        reasons,
        relaxed: bent.map((note) => note.text),
        outfitId: env.savedExact.get(key)?.id,
      },
    }
  })

  return {
    weekStart: options.weekStart,
    days: planned,
    available: new Set(dayOptions.flatMap((option) => option.pool)).size,
    gaps: weekGaps(planned, dayOptions, relaxed, env),
  }
}

// ---------------------------------------------------------------------------------------------
// One-off searches: the outfit generator (outfit-ideas.ts) asks for looks for one occasion

export type LookPieces = Look

export type LookSearch = {
  /** YYYY-MM-DD: sets the season and which wears count as recent. */
  date: string
  type: DayType
  /** Overrides for occasions beyond the four day types ("Office", "Beach"). */
  label?: string
  phrase?: string
  formality?: number
  occasions?: readonly string[]
  season?: Season
  weather?: Weather
  includeWishlist?: boolean
  seed: number
  boost?: SearchHooks['boost']
  judge?: SearchHooks['judge']
}

export type FoundLook = PlannedLook & { pieces: LookPieces }

export type LookSearchResult = {
  /** Best first; each look is a different combination. */
  looks: FoundLook[]
  /** Pieces that could go into a look. */
  available: number
  missing: CategoryGroup[]
  season: Season
  evening: boolean
  /** Caps and sunglasses that suit the day, best first. */
  accessories: string[]
}

export function searchLooks(ctx: StylistContext, search: LookSearch, limit = 60): LookSearchResult {
  const env = buildEnv(ctx, {
    weekStart: search.date,
    includeWishlist: search.includeWishlist,
    weather: search.weather,
  })
  const base = DAY_STYLES[search.type]
  if (search.occasions) env.dayOccasions[search.type] = occasionIdsFor(ctx, search.occasions)
  const weatherSeason = search.weather ? WEATHER_SEASONS[search.weather] : undefined
  const day: Day = {
    date: search.date,
    index: 0,
    type: search.type,
    label: search.label ?? DAY_TYPE_LABELS[search.type],
    phrase: search.phrase ?? DAY_PHRASES[search.type],
    style: { ...base, formality: search.formality ?? base.formality },
    season: search.season ?? weatherSeason ?? seasonOf(search.date),
    blend: search.season || weatherSeason ? undefined : blendSeason(search.date),
  }
  const option = rankDay(day, env, random(search.seed), new Set(), {
    boost: search.boost,
    judge: search.judge,
  })
  const looks: FoundLook[] = []
  const seen = new Set<string>()
  for (const scored of option.ranked) {
    if (looks.length >= limit) break
    const pieces = corePieces(scored.look)
    const itemIds = pieces.map((p) => p.item.id)
    const key = [...itemIds].sort().join(',')
    if (seen.has(key)) continue
    seen.add(key)
    looks.push({
      key,
      itemIds,
      score: Math.round(scored.score * 100) / 100,
      reasons: summarise(scored.notes),
      relaxed: [],
      outfitId: env.savedExact.get(key)?.id,
      pieces: scored.look,
    })
  }
  return {
    looks,
    available: option.pool.length,
    missing: option.missing,
    season: day.season,
    evening: day.style.evening,
    accessories: option.accessories
      .filter((entry) => search.type === 'street' || entry.profile.noun === 'sunglasses')
      .map((entry) => entry.profile.item.id),
  }
}

/** 0..1: how well a look's pieces suit a kind of day (its mood and dress level). */
export function dayFit(look: LookPieces, type: DayType, formality?: number) {
  const style = DAY_STYLES[type]
  const pieces = corePieces(look)
  const vibe = pieces.reduce((sum, p) => sum + style.vibe(p), 0) / pieces.length
  const dress = pieces.reduce((sum, p) => sum + p.formality, 0) / pieces.length
  const gap = Math.abs(dress - (formality ?? style.formality))
  return Math.max(0, Math.min(1, 0.6 * vibe + 0.4 * (1 - gap / 2)))
}
