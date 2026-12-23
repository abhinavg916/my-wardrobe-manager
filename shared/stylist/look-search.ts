/**
 * Finding a day's best looks: every combination of the strongest candidates, scored (rankDay).
 * The weekly plan uses it day by day; searchLooks runs one-off searches for the outfit generator
 * (outfit-ideas/), with hooks to pull wanted pieces in and drop looks that miss a request.
 */
import { meanBy } from 'es-toolkit'
import type { CategoryGroup, Season, Weather } from '../model/schema.ts'
import { blendSeason, seasonOf } from '../calendar/seasons.ts'
import type { Day, Env } from './candidates.ts'
import { buildEnv, eligible, occasionIdsFor, pieceScore } from './candidates.ts'
import { random } from './context.ts'
import type { StylistContext } from './context.ts'
import type { DayType } from './day-types.ts'
import { DAY_PHRASES, DAY_STYLES, DAY_TYPE_LABELS, WEATHER_SEASONS } from './day-types.ts'
import type { GarmentProfile } from './garment.ts'
import type { Look, LookReason, Scored } from './scoring.ts'
import { corePieces, scoreLook, summarise } from './scoring.ts'

export type RuleSlot = 'top' | 'bottom' | 'shoes' | 'layer'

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

const TOPS = 10
const BOTTOMS = 8
const SHOES = 6
const LAYERS = 4
const OPEN_SHIRTS = 3

export type DayOptions = {
  day: Day
  /** Every piece that could go into this day's look. */
  pool: string[]
  ranked: Scored[]
  missing: CategoryGroup[]
  counts: Record<RuleSlot, number>
  accessories: { profile: GarmentProfile; score: number }[]
}

/** Extra rules for one-off searches (the outfit generator); the weekly plan uses none. */
export type SearchHooks = {
  /** Added to a piece's quick score, to pull wanted pieces into the candidate pools. */
  boost?: (profile: GarmentProfile) => number
  /** Extra reasons for a whole look; undefined drops the look. */
  judge?: (look: Look) => readonly LookReason[] | undefined
}

export function rankDay(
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
  includeCloset?: boolean
  /** Lets kurtas and juttis in (festivals). */
  ethnic?: boolean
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
    includeCloset: search.includeCloset,
    weather: search.weather,
    ethnic: search.ethnic,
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
  const vibe = meanBy(pieces, (p) => style.vibe(p))
  const dress = meanBy(pieces, (p) => p.formality)
  const gap = Math.abs(dress - (formality ?? style.formality))
  return Math.max(0, Math.min(1, 0.6 * vibe + 0.4 * (1 - gap / 2)))
}
