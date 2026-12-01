import * as z from 'zod'
import type { CategoryGroup, Item, Outfit, WearLog } from '#shared/model/schema.ts'
import type { ClosetLookups } from '../items/search'
import { occasionLabel } from '../items/search'
import type { ClosetData } from '../items/use-closet-data'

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

export const outfitIdeasSearchSchema = z.object({
  tags: z
    .array(z.string().regex(/^[a-z]+:[a-z0-9-]+$/))
    .optional()
    .catch(undefined),
  go: z.boolean().optional().catch(undefined),
  seed: z.int().min(1).optional().catch(undefined),
  wishlist: z.boolean().optional().catch(undefined),
})

export type OutfitIdeasSearch = z.infer<typeof outfitIdeasSearchSchema>
