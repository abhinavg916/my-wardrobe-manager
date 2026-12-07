/**
 * The weekly stylist: one look a day, Monday to Sunday. Weekdays are everyday or street fits,
 * the weekend is a date night and a party. Each day's looks come from look-search.ts (scored in
 * scoring.ts); the week is then assembled greedily with variety rules (a top once a week, bottoms
 * twice and not on consecutive days, shoes three times), relaxed step by step only when the closet
 * is too small, and every relaxation is reported.
 *
 * Everything is a pure function of the closet data: the plan recomputes whenever an item is
 * added or changed, and the same week, closet and seed always give the same plan. Wear logs only
 * count up to the Monday, so logging this week's wears doesn't reshuffle the week.
 */
import { maxBy, sumBy } from 'es-toolkit'
import { addDays, daysBetween } from '../calendar/dates.ts'
import { blendSeason, seasonOf } from '../calendar/seasons.ts'
import type { CategoryGroup, Season, Weather } from '../model/schema.ts'
import type { Day, Env } from './candidates.ts'
import { buildEnv } from './candidates.ts'
import type { StylistContext } from './context.ts'
import { random } from './context.ts'
import type { DayType } from './day-types.ts'
import {
  DAY_PHRASES,
  DAY_STYLES,
  DAY_TYPE_LABELS,
  WEATHER_SEASONS,
  seedForWeek,
  weekDayTypes,
} from './day-types.ts'
import type { Gap } from './gaps.ts'
import { GROUP_NOUNS } from './gaps.ts'
import type { GarmentProfile } from './garment.ts'
import { piece } from './garment.ts'
import type { DayOptions, PlannedLook, RuleSlot } from './look-search.ts'
import { rankDay } from './look-search.ts'
import type { Scored } from './scoring.ts'
import { corePieces, summarise } from './scoring.ts'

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

const WEEKDAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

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
  const bent = (levels: Levels) => sumBy(RELAX_ORDER, (slot) => levels[slot])
  const total = sumBy(picks, (pick) => pick.scored.score - bent(pick.levels) * 1.5)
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
  ] as const
  const best = maxBy(attempts, (attempt) => attempt.total)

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
