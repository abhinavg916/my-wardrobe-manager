/**
 * Which pieces can go into a day's look: the planning context built from the closet (recent
 * wears, new arrivals, occasions, gym- and house-only pieces), the eligibility rules, and a quick
 * single-piece score that keeps the combination search small.
 */
import { daysBetween } from '../calendar/dates.ts'
import type { Brand, Item, Outfit, Season, Weather } from '../model/schema.ts'
import { bodyEffect } from '../fabrics/fabric-map.ts'
import type { StylistContext } from './context.ts'
import { buildAffinity, profileLookup, relatedOccasions } from './context.ts'
import type { DayStyle, DayType } from './day-types.ts'
import { DAY_STYLES } from './day-types.ts'
import type { GarmentProfile } from './garment.ts'

export type EnvOptions = {
  /** The Monday (or the day) whose earlier wears count as recent, YYYY-MM-DD. */
  weekStart: string
  includeWishlist?: boolean
  /** Owned pieces; true unless the caller asks for the wishlist alone. */
  includeCloset?: boolean
  weather?: Weather
  /** Kurtas and juttis may join (a festival); they're left out of every other look. */
  ethnic?: boolean
}

export type Day = {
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

export type Env = {
  ctx: StylistContext
  weekStart: string
  weather?: Weather
  includeWishlist: boolean
  includeCloset: boolean
  ethnic: boolean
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
export function occasionIdsFor(ctx: StylistContext, names: readonly string[]) {
  const byName = new Map(ctx.occasions.map((occasion) => [occasion.name.toLowerCase(), occasion]))
  const ids = new Set<string>()
  for (const name of names) {
    const occasion = byName.get(name.toLowerCase())
    if (occasion) for (const id of relatedOccasions(occasion.id, ctx.occasions)) ids.add(id)
  }
  return ids
}

export function buildEnv(ctx: StylistContext, options: EnvOptions): Env {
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
    includeCloset: options.includeCloset ?? true,
    ethnic: options.ethnic ?? false,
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

export function seasonFit(item: Item, day: Day): SeasonFit | undefined {
  if (item.seasons.length === 0) return 'unknown'
  if (item.seasons.includes(day.season)) return 'in'
  if (day.blend && item.seasons.includes(day.blend)) return 'blend'
  return undefined
}

export function eligible(p: GarmentProfile, day: Day, env: Env): boolean {
  const item = p.item
  const available =
    (env.includeCloset && item.status === 'active') ||
    (env.includeWishlist && item.status === 'wishlist')
  if (!available) return false
  if (p.specialist && !(p.specialist === 'ethnic' && env.ethnic)) return false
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
export function pieceScore(p: GarmentProfile, day: Day, env: Env, rand: () => number) {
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
  // Owned pieces win a close call; with the closet left out every piece is on the wishlist, and
  // the penalty would only lower them all.
  if (item.status === 'wishlist' && env.includeCloset) score -= 0.4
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
