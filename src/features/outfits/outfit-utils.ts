import * as z from 'zod'
import type { CategoryGroup, Item, Outfit, WearLog } from '#shared/schema.ts'
import type { ClosetLookups } from '../items/search'
import { occasionLabel } from '../items/search'
import type { ClosetData } from '../items/use-closet-data'
import { DensityParamSchema } from '../items/density'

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

export const OUTFIT_SORTS = ['recent', 'rating', 'most-worn', 'least-worn'] as const
export type OutfitSort = (typeof OUTFIT_SORTS)[number]

export const outfitsSearchSchema = z.object({
  q: z.string().optional().catch(undefined),
  brand: z.array(z.string()).optional().catch(undefined),
  occasion: z.array(z.string()).optional().catch(undefined),
  density: DensityParamSchema,
  sort: z.enum(OUTFIT_SORTS).optional().catch(undefined),
})

export type OutfitsSearch = z.infer<typeof outfitsSearchSchema>

export function filterOutfits(outfits: readonly Outfit[], search: OutfitsSearch, data: ClosetData) {
  const tokens = (search.q ?? '').toLowerCase().split(/\s+/).filter(Boolean)
  const wanted = new Set(search.occasion ?? [])
  for (const occasion of data.occasions) {
    if (occasion.parentId && wanted.has(occasion.parentId)) wanted.add(occasion.id)
  }
  const brands = new Set(search.brand ?? [])
  const filtered = outfits.filter((outfit) => {
    if (wanted.size > 0 && !outfit.occasionIds.some((id) => wanted.has(id))) return false
    if (
      brands.size > 0 &&
      !outfitItems(outfit, data).some((item) => item.brandId && brands.has(item.brandId))
    )
      return false
    if (tokens.length === 0) return true
    const text = [
      outfit.name,
      outfit.notes,
      ...outfit.tags,
      ...outfitOccasions(outfit, data.lookups),
      ...outfitItems(outfit, data).map((item) => item.name),
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
    return tokens.every((token) => text.includes(token))
  })
  const wear = new Map(filtered.map((outfit) => [outfit.id, outfitWear(outfit.id, data.wearLogs)]))
  const byRecent = (a: Outfit, b: Outfit) => b.createdAt.localeCompare(a.createdAt)
  const count = (outfit: Outfit) => wear.get(outfit.id)?.count ?? 0
  const compare: Record<OutfitSort, (a: Outfit, b: Outfit) => number> = {
    recent: byRecent,
    rating: (a, b) => (b.rating ?? 0) - (a.rating ?? 0) || byRecent(a, b),
    'most-worn': (a, b) => count(b) - count(a) || byRecent(a, b),
    'least-worn': (a, b) => count(a) - count(b) || byRecent(a, b),
  }
  return [...filtered].sort(compare[search.sort ?? 'recent'])
}

export function outfitFacetCounts(
  outfits: readonly Outfit[],
  search: OutfitsSearch,
  data: ClosetData,
  facet: 'brand' | 'occasion',
): Map<string, number> {
  const rest = filterOutfits(outfits, { ...search, [facet]: undefined }, data)
  const counts = new Map<string, number>()
  for (const outfit of rest) {
    const keys =
      facet === 'brand'
        ? new Set(outfitItems(outfit, data).flatMap((item) => (item.brandId ? [item.brandId] : [])))
        : new Set(outfit.occasionIds)
    for (const key of keys) counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  return counts
}
