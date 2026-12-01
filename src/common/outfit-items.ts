import type { CategoryGroup, Item, Outfit, WearLog } from '#shared/model/schema.ts'
import type { ClosetLookups } from './closet-lookups'
import { occasionLabel } from './closet-lookups'
import { formatRelativeDay, plural } from '@/lib/format'
import type { ClosetData } from './closet-data'

const outfitOrder: CategoryGroup[] = [
  'outerwear',
  'tops',
  'bottoms',
  'footwear',
  'accessories',
  'innerwear',
]

export function slotRank(item: Item, lookups: ClosetLookups) {
  const group = lookups.categories.get(item.categoryId)?.group
  return group ? outfitOrder.indexOf(group) : outfitOrder.length
}

export function outfitItems(
  outfit: Pick<Outfit, 'itemIds'>,
  data: Pick<ClosetData, 'items' | 'lookups'>,
) {
  const byId = new Map(data.items.map((item) => [item.id, item]))
  return outfit.itemIds
    .map((id) => byId.get(id))
    .filter((item): item is Item => item !== undefined)
    .sort((a, b) => slotRank(a, data.lookups) - slotRank(b, data.lookups))
}

export function outfitWear(outfitId: string, wearLogs: readonly WearLog[]) {
  const dates = [
    ...new Set(wearLogs.filter((log) => log.outfitId === outfitId).map((log) => log.date)),
  ]
    .sort()
    .reverse()
  return { count: dates.length, lastWorn: dates[0] }
}

export const outfitTitle = (outfit: Pick<Outfit, 'name'>) => outfit.name ?? 'Untitled outfit'

export function outfitOccasions(outfit: Pick<Outfit, 'occasionIds'>, lookups: ClosetLookups) {
  return outfit.occasionIds.flatMap((id) => {
    const occasion = lookups.occasions.get(id)
    return occasion ? [occasionLabel(occasion, lookups)] : []
  })
}

export function outfitStatusLine(outfit: Outfit, items: readonly Item[], data: ClosetData) {
  const wear = outfitWear(outfit.id, data.wearLogs)
  if (wear.count > 0 && wear.lastWorn) {
    return `Worn ${wear.count}× · ${formatRelativeDay(wear.lastWorn)}`
  }
  const onWishlist = items.filter((item) => item.status === 'wishlist').length
  if (onWishlist > 0) return `${plural(onWishlist, 'piece')} still on the wishlist`
  return 'Not worn yet'
}
