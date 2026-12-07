import { sumBy } from 'es-toolkit'
import * as z from 'zod'
import type { Textile } from '#shared/fabrics/taxonomy.ts'
import { fabricOf } from '#shared/fabrics/read-fabric.ts'
import { TEXTILE_TRAITS, TEXTILES } from '#shared/fabrics/taxonomy.ts'
import type { Category, Item } from '#shared/model/schema.ts'
import {
  CategoryGroupSchema,
  ColorFamilySchema,
  FitSchema,
  ItemStatusSchema,
  PatternSchema,
  SeasonSchema,
  TierSchema,
  WeatherSchema,
} from '#shared/model/schema.ts'
import type { WearIndex } from '#shared/stats/wear-stats.ts'
import { isOwned, ITEM_SORTS, notWornSince, sortItems } from '#shared/stats/wear-stats.ts'
import type { Outfit } from '#shared/model/schema.ts'
import type { ClosetLookups } from '@/common/closet-lookups'
import { matchesQuery, occasionLabel } from '@/common/closet-lookups'
import { colorLabel } from '@/common/colors'
import { DensityParamSchema } from '@/common/density'
import { fitLabels, patternLabels, seasonLabels, tierLabels, weatherLabels } from '@/common/labels'

const list = <T extends z.ZodType>(schema: T) => z.array(schema).optional().catch(undefined)

const TextileSchema = z.enum(TEXTILES)

export const CLOSET_SORTS = [...ITEM_SORTS, 'photos', 'unlocks'] as const
export type ClosetSort = (typeof CLOSET_SORTS)[number]

export const closetSearchSchema = z.object({
  q: z.string().optional().catch(undefined),
  status: ItemStatusSchema.optional().catch(undefined),
  group: CategoryGroupSchema.optional().catch(undefined),
  category: list(z.string()),
  brand: list(z.string()),
  color: list(ColorFamilySchema),
  occasion: list(z.string()),
  weather: list(WeatherSchema),
  season: list(SeasonSchema),
  fit: list(FitSchema),
  pattern: list(PatternSchema),
  tier: list(TierSchema),
  fabric: list(TextileSchema),
  material: list(z.string()),
  tag: list(z.string()),
  withPhoto: z.boolean().optional().catch(undefined),
  idle: z.boolean().optional().catch(undefined),
  noPhoto: z.boolean().optional().catch(undefined),
  noBrand: z.boolean().optional().catch(undefined),
  sort: z.enum(CLOSET_SORTS).optional().catch(undefined),
  density: DensityParamSchema,
  layout: z.enum(['list']).optional().catch(undefined),
  open: z.enum(['add', 'request']).optional().catch(undefined),
})

export type ClosetSearch = z.infer<typeof closetSearchSchema>

export type ClosetStatus = ClosetSearch['status']

export function inScope(item: Item, status: ClosetStatus) {
  return status ? item.status === status : isOwned(item)
}

export const listFilterKeys = [
  'category',
  'brand',
  'color',
  'occasion',
  'weather',
  'season',
  'fit',
  'pattern',
  'tier',
  'fabric',
  'material',
  'tag',
] as const

export type ListFilterKey = (typeof listFilterKeys)[number]

function expandOccasions(selected: readonly string[], lookups: ClosetLookups) {
  const ids = new Set(selected)
  for (const occasion of lookups.occasions.values()) {
    if (occasion.parentId && ids.has(occasion.parentId)) ids.add(occasion.id)
  }
  return ids
}

const anyOf = <T>(selected: readonly T[] | undefined, values: readonly T[]) =>
  !selected?.length || values.some((value) => selected.includes(value))

const oneOf = <T>(selected: readonly T[] | undefined, value: T | undefined) =>
  !selected?.length || (value !== undefined && selected.includes(value))

export const IDLE_DAYS = 90

export type WearContext = { wearIndex: WearIndex; today: string }

export function idleIds(items: readonly Item[], wear: WearContext) {
  return new Set(
    notWornSince(items, wear.wearIndex, wear.today, IDLE_DAYS).map(({ item }) => item.id),
  )
}

export function filterItems(
  items: readonly Item[],
  search: ClosetSearch,
  lookups: ClosetLookups,
  wear?: WearContext,
) {
  const textileOf = (item: Item): Textile | undefined =>
    fabricOf(item, lookups.categories.get(item.categoryId))?.textile
  const occasions = search.occasion?.length ? expandOccasions(search.occasion, lookups) : null
  const idle = search.idle && wear ? idleIds(items, wear) : null

  return items.filter((item) => {
    if (!inScope(item, search.status)) return false
    if (search.group && lookups.categories.get(item.categoryId)?.group !== search.group)
      return false
    if (!oneOf(search.category, item.categoryId)) return false
    if (!oneOf(search.brand, item.brandId)) return false
    if (
      !anyOf(
        search.color,
        item.colors.map((color) => color.family),
      )
    )
      return false
    if (occasions && !item.occasionIds.some((id) => occasions.has(id))) return false
    if (!anyOf(search.weather, item.weather)) return false
    if (!anyOf(search.season, item.seasons)) return false
    if (!oneOf(search.fit, item.fit)) return false
    if (!oneOf(search.pattern, item.pattern)) return false
    if (!oneOf(search.tier, item.tier)) return false
    if (search.fabric?.length && !search.fabric.some((textile) => textile === textileOf(item)))
      return false
    if (!anyOf(search.material, item.materials)) return false
    if (!anyOf(search.tag, item.tags)) return false
    if (search.withPhoto && item.imageIds.length === 0) return false
    if (idle && !idle.has(item.id)) return false
    if (search.noPhoto && item.imageIds.length > 0) return false
    if (search.noBrand && item.brandId) return false
    return matchesQuery(item, search.q, lookups)
  })
}

export function facetCounts(
  items: readonly Item[],
  search: ClosetSearch,
  lookups: ClosetLookups,
  facet: 'group' | 'category' | 'brand' | 'occasion' | 'season',
): Map<string, number> {
  const rest = filterItems(items, { ...search, [facet]: undefined }, lookups)
  const counts = new Map<string, number>()
  const bump = (key: string) => counts.set(key, (counts.get(key) ?? 0) + 1)
  if (facet === 'group') {
    for (const item of rest) {
      const group = lookups.categories.get(item.categoryId)?.group
      if (group) bump(group)
    }
  } else if (facet === 'category') {
    for (const item of rest) bump(item.categoryId)
  } else if (facet === 'brand') {
    for (const item of rest) if (item.brandId) bump(item.brandId)
  } else if (facet === 'season') {
    for (const item of rest) for (const season of item.seasons) bump(season)
  } else {
    for (const occasion of lookups.occasions.values()) {
      const ids = expandOccasions([occasion.id], lookups)
      const count = rest.filter((item) => item.occasionIds.some((id) => ids.has(id))).length
      if (count > 0) counts.set(occasion.id, count)
    }
  }
  return counts
}

export type ActiveFilter = { key: ListFilterKey; value: string; label: string }

export function activeFilters(search: ClosetSearch, lookups: ClosetLookups): ActiveFilter[] {
  const label = (key: ListFilterKey, value: string): string => {
    switch (key) {
      case 'category':
        return lookups.categories.get(value)?.name ?? value
      case 'brand':
        return lookups.brands.get(value)?.name ?? value
      case 'occasion': {
        const occasion = lookups.occasions.get(value)
        return occasion ? occasionLabel(occasion, lookups) : value
      }
      case 'color':
        return colorLabel({ family: ColorFamilySchema.parse(value) })
      case 'weather':
        return weatherLabels[WeatherSchema.parse(value)]
      case 'fit':
        return fitLabels[FitSchema.parse(value)]
      case 'pattern':
        return patternLabels[PatternSchema.parse(value)]
      case 'tier':
        return tierLabels[TierSchema.parse(value)]
      case 'season':
        return seasonLabels[SeasonSchema.parse(value)]
      case 'fabric':
        return TEXTILE_TRAITS[TextileSchema.parse(value)].label
      default:
        return value
    }
  }
  return listFilterKeys.flatMap((key) =>
    (search[key] ?? []).map((value) => ({ key, value, label: label(key, value) })),
  )
}

export const countFilters = (search: ClosetSearch) =>
  sumBy(listFilterKeys, (key) => search[key]?.length ?? 0) +
  (search.withPhoto ? 1 : 0) +
  (search.idle ? 1 : 0) +
  (search.noPhoto ? 1 : 0) +
  (search.noBrand ? 1 : 0)

function unlockScores(outfits: readonly Outfit[], owned: (id: string) => boolean) {
  const scores = new Map<string, number>()
  for (const outfit of outfits) {
    for (const id of outfit.itemIds) {
      const lastMissing = outfit.itemIds.every((other) => other === id || owned(other))
      scores.set(id, (scores.get(id) ?? 0) + (lastMissing ? 10 : 1))
    }
  }
  return scores
}

export function sortCloset(
  items: readonly Item[],
  sort: ClosetSort,
  context: { wearIndex: WearIndex; outfits: readonly Outfit[]; allItems: readonly Item[] },
): Item[] {
  if (sort === 'photos') {
    const recent = sortItems(items, context.wearIndex, 'recent')
    const hasPhoto = (item: Item) => (item.imageIds.length > 0 ? 0 : 1)
    return recent.sort((a, b) => hasPhoto(a) - hasPhoto(b))
  }
  if (sort === 'unlocks') {
    const status = new Map(context.allItems.map((item) => [item.id, item.status]))
    const scores = unlockScores(context.outfits, (id) => {
      const value = status.get(id)
      return value !== undefined && value !== 'wishlist' && value !== 'retired'
    })
    const recent = sortItems(items, context.wearIndex, 'recent')
    return recent.sort((a, b) => (scores.get(b.id) ?? 0) - (scores.get(a.id) ?? 0))
  }
  return sortItems(items, context.wearIndex, sort)
}

export type Shelf = { category?: Category; items: Item[] }

export function shelve(items: readonly Item[], categories: readonly Category[]): Shelf[] {
  const byCategory = new Map<string, Item[]>()
  for (const item of items) {
    const entries = byCategory.get(item.categoryId)
    if (entries) entries.push(item)
    else byCategory.set(item.categoryId, [item])
  }
  const shelves: Shelf[] = categories.flatMap((category) => {
    const entries = byCategory.get(category.id)
    return entries ? [{ category, items: entries }] : []
  })
  const known = new Set(categories.map((category) => category.id))
  const rest = items.filter((item) => !known.has(item.categoryId))
  return rest.length > 0 ? [...shelves, { items: rest }] : shelves
}

export const shelfOrder = (items: readonly Item[], categories: readonly Category[]) =>
  shelve(items, categories).flatMap((shelf) => shelf.items)
