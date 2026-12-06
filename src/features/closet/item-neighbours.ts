import { useMemo } from 'react'
import { toLocalIsoDate } from '#shared/calendar/dates.ts'
import type { Item } from '#shared/model/schema.ts'
import { readRemembered } from '@/lib/remembered-search'
import type { ClosetData } from '@/common/closet-data'
import type { ClosetSearch } from './search'
import { closetSearchSchema, filterItems, inScope, sortCloset } from './search'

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
    let list = sortCloset(filterItems(data.items, search, data.lookups, wear), sort, context)
    if (!list.some((entry) => entry.id === item.id)) {
      const status = item.status === 'wishlist' ? 'wishlist' : undefined
      list = sortCloset(
        data.items.filter((entry) => inScope(entry, status) || entry.id === item.id),
        sort,
        context,
      )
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
