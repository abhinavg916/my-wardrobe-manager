/**
 * Everything derived from wear logs. Nothing here is stored: wear counts, last-worn dates and cost
 * per wear are always computed from `wearLogs`, so they can never drift out of sync.
 *
 * Wearing an item more than once on the same day counts as one wear.
 */
import { daysBetween } from './dates.ts'
import type { Category, CategoryGroup, Item, ItemStatus, WearLog } from './schema.ts'
import { CATEGORY_GROUPS } from './schema.ts'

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
    const since = lastWorn ?? item.purchasedAt ?? item.createdAt.slice(0, 10)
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
