/**
 * Everything derived from wear logs. Nothing here is stored: wear counts, last-worn dates and cost
 * per wear are always computed from `wearLogs`, so they can never drift out of sync.
 *
 * Wearing an item more than once on the same day counts as one wear.
 */
import { addDays, daysBetween, startOfWeek } from '../calendar/dates.ts'
import type {
  Category,
  CategoryGroup,
  ColorFamily,
  Item,
  ItemStatus,
  WearLog,
} from '../model/schema.ts'
import { CATEGORY_GROUPS } from '../model/schema.ts'

export type WearStats = {
  /** Number of distinct days worn. */
  count: number
  /** Most recent day worn (YYYY-MM-DD). */
  lastWorn?: string
  /** Distinct days worn, newest first. */
  dates: string[]
}

export type WearIndex = ReadonlyMap<string, WearStats>

const NEVER_WORN: WearStats = Object.freeze({ count: 0, dates: [] as string[] })

/** One pass over the logs; look items up with `wearStatsFor`. */
export function buildWearIndex(wearLogs: readonly WearLog[]): WearIndex {
  const datesByItem = new Map<string, Set<string>>()
  for (const log of wearLogs) {
    for (const itemId of log.itemIds) {
      let dates = datesByItem.get(itemId)
      if (!dates) datesByItem.set(itemId, (dates = new Set()))
      dates.add(log.date)
    }
  }
  const index = new Map<string, WearStats>()
  for (const [itemId, dateSet] of datesByItem) {
    // YYYY-MM-DD strings sort chronologically.
    const dates = [...dateSet].sort().reverse()
    index.set(itemId, { count: dates.length, lastWorn: dates[0], dates })
  }
  return index
}

export function wearStatsFor(index: WearIndex, itemId: string): WearStats {
  return index.get(itemId) ?? NEVER_WORN
}

export function wearCount(itemId: string, wearLogs: readonly WearLog[]): number {
  return wearStatsFor(buildWearIndex(wearLogs), itemId).count
}

export function lastWorn(itemId: string, wearLogs: readonly WearLog[]): string | undefined {
  return wearStatsFor(buildWearIndex(wearLogs), itemId).lastWorn
}

/**
 * Total paid (price × quantity) divided by wears. `undefined` when there's no price or it has
 * never been worn (the UI shows "not worn yet" rather than a misleading number).
 */
export function costPerWear(
  item: Pick<Item, 'price' | 'quantity'>,
  wears: number,
): number | undefined {
  if (item.price === undefined || wears <= 0) return undefined
  return (item.price * item.quantity) / wears
}

// ---------------------------------------------------------------------------------------------
// Status helpers

const OWNED: readonly ItemStatus[] = ['active', 'laundry', 'stored']
const IN_ROTATION: readonly ItemStatus[] = ['active', 'laundry']

/** Owned right now (not wishlist, not retired). */
export const isOwned = (item: Pick<Item, 'status'>) => OWNED.includes(item.status)
/** Owned and not put away; what you'd actually pick from today. */
export const isInRotation = (item: Pick<Item, 'status'>) => IN_ROTATION.includes(item.status)

// ---------------------------------------------------------------------------------------------
// Sorting & ranking

export const ITEM_SORTS = ['recent', 'most-worn', 'least-worn', 'last-worn'] as const
export type ItemSort = (typeof ITEM_SORTS)[number]

/** Returns a new array. Ties fall back to newest-added first. */
export function sortItems<T extends Item>(
  items: readonly T[],
  index: WearIndex,
  sort: ItemSort,
): T[] {
  const byRecent = (a: T, b: T) => b.createdAt.localeCompare(a.createdAt)
  const stats = (item: T) => wearStatsFor(index, item.id)

  const compare: Record<ItemSort, (a: T, b: T) => number> = {
    recent: byRecent,
    'most-worn': (a, b) => stats(b).count - stats(a).count || byRecent(a, b),
    'least-worn': (a, b) => stats(a).count - stats(b).count || byRecent(a, b),
    // Most recently worn first; never-worn items go last.
    'last-worn': (a, b) =>
      (stats(b).lastWorn ?? '').localeCompare(stats(a).lastWorn ?? '') || byRecent(a, b),
  }
  return [...items].sort(compare[sort])
}

export type NotWornEntry<T extends Item = Item> = {
  item: T
  lastWorn?: string
  /** Days since last worn, or since it was bought/added if never worn. */
  idleDays: number
}

/**
 * Items in rotation that haven't been worn for at least `minDays`, longest idle first.
 * Never-worn items count from their purchase date (or the date they were added), so a shirt you
 * bought last week doesn't show up just because you haven't worn it yet. Stored items are
 * skipped: they're put away on purpose.
 */
export function notWornSince<T extends Item>(
  items: readonly T[],
  index: WearIndex,
  today: string,
  minDays = 90,
): NotWornEntry<T>[] {
  const entries: NotWornEntry<T>[] = []
  for (const item of items) {
    if (!isInRotation(item)) continue
    const { lastWorn } = wearStatsFor(index, item.id)
    // purchasedAt is a month (YYYY-MM): count from its first day.
    const since =
      lastWorn ?? (item.purchasedAt ? `${item.purchasedAt}-01` : item.createdAt.slice(0, 10))
    const idleDays = daysBetween(since, today)
    if (idleDays >= minDays) entries.push({ item, lastWorn, idleDays })
  }
  return entries.sort((a, b) => b.idleDays - a.idleDays)
}

export type CategoryCount = { category: Category; count: number }

/** Owned items per category, in display order (group, then sortOrder, then name). Includes zeros. */
export function countByCategory(
  items: readonly Item[],
  categories: readonly Category[],
): CategoryCount[] {
  const counts = new Map<string, number>()
  for (const item of items) {
    if (isOwned(item)) counts.set(item.categoryId, (counts.get(item.categoryId) ?? 0) + 1)
  }
  return sortCategories(categories).map((category) => ({
    category,
    count: counts.get(category.id) ?? 0,
  }))
}

const groupRank = (group: CategoryGroup) => CATEGORY_GROUPS.indexOf(group)

export function sortCategories<T extends Category>(categories: readonly T[]): T[] {
  return [...categories].sort(
    (a, b) =>
      groupRank(a.group) - groupRank(b.group) ||
      a.sortOrder - b.sortOrder ||
      a.name.localeCompare(b.name),
  )
}

// ---------------------------------------------------------------------------------------------
// Wardrobe-level numbers for the stats page

const totalPrice = (item: Pick<Item, 'price' | 'quantity'>) => (item.price ?? 0) * item.quantity

export type WardrobeSummary = {
  owned: number
  wishlist: number
  /** What the owned pieces cost (price × quantity; pieces without a price count as 0). */
  spent: number
  wishlistCost: number
  daysLogged: number
  daysLoggedThisMonth: number
  /** Owned pieces in rotation that have never been worn. */
  neverWorn: number
  /** Total paid for worn, priced pieces divided by their wears. */
  averageCostPerWear?: number
}

export function wardrobeSummary(
  items: readonly Item[],
  wearLogs: readonly WearLog[],
  index: WearIndex,
  today: string,
): WardrobeSummary {
  const owned = items.filter(isOwned)
  const wishlist = items.filter((item) => item.status === 'wishlist')
  const days = new Set(wearLogs.map((log) => log.date))
  const month = today.slice(0, 7)
  let paidForWorn = 0
  let wears = 0
  for (const item of owned) {
    const { count } = wearStatsFor(index, item.id)
    if (item.price === undefined || count === 0) continue
    paidForWorn += totalPrice(item)
    wears += count
  }
  return {
    owned: owned.length,
    wishlist: wishlist.length,
    spent: owned.reduce((sum, item) => sum + totalPrice(item), 0),
    wishlistCost: wishlist.reduce((sum, item) => sum + totalPrice(item), 0),
    daysLogged: days.size,
    daysLoggedThisMonth: [...days].filter((day) => day.startsWith(month)).length,
    neverWorn: owned.filter((item) => isInRotation(item) && !index.has(item.id)).length,
    averageCostPerWear: wears > 0 ? paidForWorn / wears : undefined,
  }
}

export type WeekCount = { weekStart: string; days: number }

/** Distinct logged days per Monday-to-Sunday week, oldest first, ending with this week. */
export function daysLoggedByWeek(
  wearLogs: readonly WearLog[],
  today: string,
  weeks = 12,
): WeekCount[] {
  const thisWeek = startOfWeek(today)
  const result: WeekCount[] = Array.from({ length: weeks }, (_, i) => ({
    weekStart: addDays(thisWeek, (i - weeks + 1) * 7),
    days: 0,
  }))
  const slot = new Map(result.map((week) => [week.weekStart, week]))
  for (const day of new Set(wearLogs.map((log) => log.date))) {
    const week = slot.get(startOfWeek(day))
    if (week) week.days += 1
  }
  return result
}

export type ColorCount = { family: ColorFamily; count: number }

/** Owned pieces by main colour (the first colour), most common first. */
export function countByMainColor(items: readonly Item[]): ColorCount[] {
  const counts = new Map<ColorFamily, number>()
  for (const item of items) {
    const family = item.colors[0]?.family
    if (isOwned(item) && family) counts.set(family, (counts.get(family) ?? 0) + 1)
  }
  return [...counts]
    .map(([family, count]) => ({ family, count }))
    .sort((a, b) => b.count - a.count || a.family.localeCompare(b.family))
}

export type BrandTotal = {
  brandId: string | undefined
  owned: number
  wishlist: number
  spent: number
}

/** Per brand (undefined = no brand): owned and wishlist counts and what the owned pieces cost. */
export function totalsByBrand(items: readonly Item[]): BrandTotal[] {
  const totals = new Map<string | undefined, BrandTotal>()
  for (const item of items) {
    const owned = isOwned(item)
    if (!owned && item.status !== 'wishlist') continue
    const total = totals.get(item.brandId) ?? {
      brandId: item.brandId,
      owned: 0,
      wishlist: 0,
      spent: 0,
    }
    if (owned) {
      total.owned += 1
      total.spent += totalPrice(item)
    } else total.wishlist += 1
    totals.set(item.brandId, total)
  }
  return [...totals.values()].sort((a, b) => b.spent - a.spent || b.owned - a.owned)
}

export type CostPerWearEntry<T extends Item = Item> = {
  item: T
  wears: number
  costPerWear: number
}

/** Owned, priced pieces that have been worn, cheapest per wear first. */
export function costPerWearRanking<T extends Item>(
  items: readonly T[],
  index: WearIndex,
): CostPerWearEntry<T>[] {
  const entries: CostPerWearEntry<T>[] = []
  for (const item of items) {
    if (!isOwned(item)) continue
    const wears = wearStatsFor(index, item.id).count
    const value = costPerWear(item, wears)
    if (value !== undefined) entries.push({ item, wears, costPerWear: value })
  }
  return entries.sort((a, b) => a.costPerWear - b.costPerWear)
}
