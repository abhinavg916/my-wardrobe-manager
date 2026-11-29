import type { CategoryGroup, Item, Outfit, Trip } from '#shared/schema.ts'
import { CATEGORY_GROUPS } from '#shared/schema.ts'
import type { ClosetData } from '../items/use-closet-data'
import { outfitItems } from '../outfits/outfit-utils'

export function tripDates(trip: Pick<Trip, 'days'>) {
  const dates = trip.days.map((day) => day.date).sort()
  return { start: dates[0], end: dates[dates.length - 1], count: new Set(dates).size }
}

export const tripLooks = (trip: Pick<Trip, 'days'>) => trip.days.flatMap((day) => day.looks)

export function lookOutfit(outfitId: string | undefined, data: Pick<ClosetData, 'outfits'>) {
  return outfitId ? data.outfits.find((outfit) => outfit.id === outfitId) : undefined
}

export function tripOutfits(trip: Pick<Trip, 'days'>, data: Pick<ClosetData, 'outfits'>) {
  const outfits = new Map<string, Outfit>()
  for (const look of tripLooks(trip)) {
    const outfit = lookOutfit(look.outfitId, data)
    if (outfit) outfits.set(outfit.id, outfit)
  }
  return [...outfits.values()]
}

export function tripPieces(trip: Pick<Trip, 'days'>, data: ClosetData) {
  const pieces = new Map<string, Item>()
  for (const outfit of tripOutfits(trip, data)) {
    for (const item of outfitItems(outfit, data)) pieces.set(item.id, item)
  }
  return [...pieces.values()]
}

export function piecesByGroup(items: readonly Item[], data: Pick<ClosetData, 'lookups'>) {
  const groups = new Map<CategoryGroup, Item[]>()
  for (const item of items) {
    const group = data.lookups.categories.get(item.categoryId)?.group
    if (!group) continue
    groups.set(group, [...(groups.get(group) ?? []), item])
  }
  return CATEGORY_GROUPS.flatMap((group) => {
    const list = groups.get(group)
    return list ? [{ group, items: list }] : []
  })
}
