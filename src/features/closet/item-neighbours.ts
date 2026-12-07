import { useMemo } from 'react'
import { toLocalIsoDate } from '#shared/calendar/dates.ts'
import type { Item } from '#shared/model/schema.ts'
import { readRemembered } from '@/lib/remembered-search'
import type { ClosetData } from '@/common/closet-data'
import type { ClosetSearch } from './search'
import { filterItems, inScope, shelfOrder, sortCloset } from './filtering'
import { closetSearchSchema } from './search'

function rememberedSearch(item: Item): ClosetSearch {
  const wishlist = item.status === 'wishlist'
  const saved =
    closetSearchSchema.safeParse(
      readRemembered(wishlist ? 'wishlist-filters' : 'closet-filters') ?? {},
    ).data ?? {}
  return wishlist ? { ...saved, status: 'wishlist' } : saved
}

export function useItemNeighbours(item: Item, data: ClosetData) {
  return useMemo(() => {
    const search = rememberedSearch(item)
    const wear = { wearIndex: data.wearIndex, today: toLocalIsoDate() }
    const context = { wearIndex: data.wearIndex, outfits: data.outfits, allItems: data.items }
    const sort = search.sort ?? 'recent'
    const ordered = (items: readonly Item[]) =>
      shelfOrder(sortCloset(items, sort, context), data.categories)
    let list = ordered(filterItems(data.items, search, data.lookups, wear))
    if (!list.some((entry) => entry.id === item.id)) {
      const status = item.status === 'wishlist' ? 'wishlist' : undefined
      list = ordered(data.items.filter((entry) => inScope(entry, status) || entry.id === item.id))
    }
    const index = list.findIndex((entry) => entry.id === item.id)
    return {
      previous: index > 0 ? list[index - 1] : undefined,
      next: index >= 0 ? list[index + 1] : undefined,
      position: index + 1,
      total: list.length,
    }
  }, [item, data])
}
