import { describe, expect, it } from 'vitest'
import { daysBetween, toLocalIsoDate } from './dates.ts'
import type { Category, Item, WearLog } from './schema.ts'
import {
  buildWearIndex,
  costPerWear,
  countByCategory,
  isInRotation,
  isOwned,
  lastWorn,
  notWornSince,
  sortItems,
  wearCount,
  wearStatsFor,
} from './stats.ts'

let seq = 0
function item(overrides: Partial<Item> = {}): Item {
  seq++
  return {
    id: `item-${seq}`,
    name: `Item ${seq}`,
    categoryId: 'cat-tops',
    colors: [],
    materials: [],
    occasionIds: [],
    weather: [],
    tags: [],
    quantity: 1,
    status: 'active',
    attributes: {},
    imageIds: [],
    createdAt: '2026-01-01T10:00:00.000Z',
    updatedAt: '2026-01-01T10:00:00.000Z',
    ...overrides,
  }
}

const log = (date: string, ...itemIds: string[]): WearLog => ({ id: `log-${date}`, date, itemIds })

describe('wear index', () => {
  const logs = [
    log('2026-03-01', 'a', 'b'),
    log('2026-03-05', 'a'),
    log('2026-03-05', 'a'), // second log on the same day: still one wear
    log('2026-02-10', 'a'),
  ]

  it('counts distinct days and finds the most recent one', () => {
    const index = buildWearIndex(logs)
    expect(wearStatsFor(index, 'a')).toEqual({
      count: 3,
      lastWorn: '2026-03-05',
      dates: ['2026-03-05', '2026-03-01', '2026-02-10'],
    })
    expect(wearStatsFor(index, 'b')).toEqual({
      count: 1,
      lastWorn: '2026-03-01',
      dates: ['2026-03-01'],
    })
  })

  it('reports never-worn items as zero', () => {
    expect(wearStatsFor(buildWearIndex(logs), 'unknown')).toEqual({ count: 0, dates: [] })
    expect(wearCount('unknown', logs)).toBe(0)
    expect(lastWorn('unknown', logs)).toBeUndefined()
  })

  it('has single-item conveniences', () => {
    expect(wearCount('a', logs)).toBe(3)
    expect(lastWorn('a', logs)).toBe('2026-03-05')
  })
})

describe('costPerWear', () => {
  it('divides the total paid by wears', () => {
    expect(costPerWear({ price: 1500, quantity: 1 }, 3)).toBe(500)
  })

  it('accounts for quantity (two identical tees share the wear count)', () => {
    expect(costPerWear({ price: 1490, quantity: 2 }, 10)).toBe(298)
  })

  it('is undefined without a price or before the first wear', () => {
    expect(costPerWear({ price: undefined, quantity: 1 }, 5)).toBeUndefined()
    expect(costPerWear({ price: 999, quantity: 1 }, 0)).toBeUndefined()
  })

  it('treats a free item as costing nothing per wear', () => {
    expect(costPerWear({ price: 0, quantity: 1 }, 4)).toBe(0)
  })
})

describe('status helpers', () => {
  it('owned excludes wishlist and retired', () => {
    expect(
      ['wishlist', 'active', 'laundry', 'stored', 'retired'].map((status) =>
        isOwned(item({ status: status as Item['status'] })),
      ),
    ).toEqual([false, true, true, true, false])
  })

  it('in rotation also excludes stored', () => {
    expect(isInRotation(item({ status: 'laundry' }))).toBe(true)
    expect(isInRotation(item({ status: 'stored' }))).toBe(false)
  })
})

describe('sortItems', () => {
  const oldest = item({ id: 'oldest', createdAt: '2026-01-01T00:00:00.000Z' })
  const middle = item({ id: 'middle', createdAt: '2026-02-01T00:00:00.000Z' })
  const newest = item({ id: 'newest', createdAt: '2026-03-01T00:00:00.000Z' })
  const items = [middle, oldest, newest]
  const index = buildWearIndex([
    log('2026-03-10', 'oldest'),
    log('2026-03-11', 'oldest'),
    log('2026-03-20', 'middle'),
  ])
  const ids = (sorted: Item[]) => sorted.map((i) => i.id)

  it('recent: newest added first', () => {
    expect(ids(sortItems(items, index, 'recent'))).toEqual(['newest', 'middle', 'oldest'])
  })

  it('most-worn: highest count first, ties by newest', () => {
    expect(ids(sortItems(items, index, 'most-worn'))).toEqual(['oldest', 'middle', 'newest'])
  })

  it('least-worn: lowest count first', () => {
    expect(ids(sortItems(items, index, 'least-worn'))).toEqual(['newest', 'middle', 'oldest'])
  })

  it('last-worn: most recently worn first, never-worn last', () => {
    expect(ids(sortItems(items, index, 'last-worn'))).toEqual(['middle', 'oldest', 'newest'])
  })

  it('does not mutate its input', () => {
    sortItems(items, index, 'recent')
    expect(ids(items)).toEqual(['middle', 'oldest', 'newest'])
  })
})

describe('notWornSince', () => {
  const today = '2026-06-30'

  it('lists items idle for at least N days, longest idle first', () => {
    const a = item({ id: 'a' })
    const b = item({ id: 'b' })
    const c = item({ id: 'c' })
    const index = buildWearIndex([
      log('2026-01-15', 'a'),
      log('2026-03-01', 'b'),
      log('2026-06-01', 'c'),
    ])
    const result = notWornSince([a, b, c], index, today)
    expect(result.map((e) => [e.item.id, e.lastWorn, e.idleDays])).toEqual([
      ['a', '2026-01-15', 166],
      ['b', '2026-03-01', 121],
    ])
  })

  it('counts never-worn items from purchase date, else from when they were added', () => {
    const boughtLongAgo = item({ id: 'old', purchasedAt: '2025-12-01' })
    const boughtLastWeek = item({ id: 'new', purchasedAt: '2026-06-23' })
    const addedLongAgo = item({ id: 'added', createdAt: '2026-02-01T09:00:00.000Z' })
    const result = notWornSince(
      [boughtLongAgo, boughtLastWeek, addedLongAgo],
      buildWearIndex([]),
      today,
    )
    expect(result.map((e) => e.item.id)).toEqual(['old', 'added'])
  })

  it('skips stored, wishlist and retired items', () => {
    const items = (['stored', 'wishlist', 'retired', 'laundry'] as const).map((status) =>
      item({ id: status, status, purchasedAt: '2025-01-01' }),
    )
    expect(notWornSince(items, buildWearIndex([]), today).map((e) => e.item.id)).toEqual([
      'laundry',
    ])
  })

  it('respects a custom threshold, inclusive', () => {
    const a = item({ id: 'a' })
    const index = buildWearIndex([log('2026-06-20', 'a')])
    expect(notWornSince([a], index, today, 10)).toHaveLength(1)
    expect(notWornSince([a], index, today, 11)).toHaveLength(0)
  })
})

describe('countByCategory', () => {
  const categories: Category[] = [
    { id: 'shoes', name: 'Sneakers', group: 'footwear', sortOrder: 0 },
    { id: 'polo', name: 'Polos', group: 'tops', sortOrder: 1 },
    { id: 'tee', name: 'T-shirts', group: 'tops', sortOrder: 0 },
    { id: 'belt', name: 'Belts', group: 'accessories', sortOrder: 0 },
  ]

  it('counts owned items per category in display order, including empty ones', () => {
    const items = [
      item({ categoryId: 'tee' }),
      item({ categoryId: 'tee', status: 'laundry' }),
      item({ categoryId: 'tee', status: 'retired' }),
      item({ categoryId: 'shoes', status: 'wishlist' }),
      item({ categoryId: 'shoes', status: 'stored' }),
    ]
    expect(countByCategory(items, categories).map((c) => [c.category.id, c.count])).toEqual([
      ['tee', 2],
      ['polo', 0],
      ['shoes', 1],
      ['belt', 0],
    ])
  })
})

describe('dates', () => {
  it('daysBetween counts calendar days, ignoring DST changes', () => {
    expect(daysBetween('2026-03-01', '2026-04-01')).toBe(31)
    expect(daysBetween('2026-10-20', '2026-11-10')).toBe(21)
    expect(daysBetween('2026-01-10', '2026-01-01')).toBe(-9)
    expect(daysBetween('2024-02-28', '2024-03-01')).toBe(2)
  })

  it('toLocalIsoDate uses the local calendar date', () => {
    expect(toLocalIsoDate(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
    expect(toLocalIsoDate(new Date(2026, 11, 31, 0, 1))).toBe('2026-12-31')
  })
})
