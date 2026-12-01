import * as z from 'zod'
import type { Textile } from '#shared/fabrics/taxonomy.ts'
import { fabricOf } from '#shared/fabrics/read-fabric.ts'
import { TEXTILE_TRAITS, TEXTILES } from '#shared/fabrics/taxonomy.ts'
import type { Brand, Category, Item, Occasion } from '#shared/model/schema.ts'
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
import { isOwned, ITEM_SORTS } from '#shared/stats/wear-stats.ts'
import { colorLabel } from './colors'
import { DensityParamSchema } from './density'
import {
  colorFamilyLabels,
  fitLabels,
  groupLabels,
  patternLabels,
  seasonLabels,
  tierLabels,
  weatherLabels,
} from './labels'

const list = <T extends z.ZodType>(schema: T) => z.array(schema).optional().catch(undefined)

const TextileSchema = z.enum(TEXTILES)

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
  noPhoto: z.boolean().optional().catch(undefined),
  sort: z.enum(ITEM_SORTS).optional().catch(undefined),
  density: DensityParamSchema,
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

export type ClosetLookups = {
  categories: ReadonlyMap<string, Category>
  brands: ReadonlyMap<string, Brand>
  occasions: ReadonlyMap<string, Occasion>
}

export function buildLookups(
  categories: readonly Category[],
  brands: readonly Brand[],
  occasions: readonly Occasion[],
): ClosetLookups {
  return {
    categories: new Map(categories.map((category) => [category.id, category])),
    brands: new Map(brands.map((brand) => [brand.id, brand])),
    occasions: new Map(occasions.map((occasion) => [occasion.id, occasion])),
  }
}

export function occasionLabel(occasion: Occasion, lookups: ClosetLookups) {
  const parent = occasion.parentId ? lookups.occasions.get(occasion.parentId) : undefined
  return parent ? `${parent.name} › ${occasion.name}` : occasion.name
}

function searchText(item: Item, lookups: ClosetLookups) {
  return [
    item.name,
    item.productName,
    item.articleNo,
    item.size,
    item.notes,
    item.pairsWith,
    item.brandId && lookups.brands.get(item.brandId)?.name,
    lookups.categories.get(item.categoryId)?.name,
    ...item.colors.flatMap((color) => [color.name, colorFamilyLabels[color.family]]),
    ...item.tags,
    ...item.materials,
    ...Object.entries(item.attributes).flat(),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()
}

export function matchesQuery(item: Item, q: string | undefined, lookups: ClosetLookups) {
  const tokens = (q ?? '').toLowerCase().split(/\s+/).filter(Boolean)
  if (tokens.length === 0) return true
  const text = searchText(item, lookups)
  return tokens.every((token) => text.includes(token))
}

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

export function filterItems(items: readonly Item[], search: ClosetSearch, lookups: ClosetLookups) {
  const textileOf = (item: Item): Textile | undefined =>
    fabricOf(item, lookups.categories.get(item.categoryId))?.textile
  const occasions = search.occasion?.length ? expandOccasions(search.occasion, lookups) : null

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
    if (search.noPhoto && item.imageIds.length > 0) return false
    return matchesQuery(item, search.q, lookups)
  })
}

export function facetCounts(
  items: readonly Item[],
  search: ClosetSearch,
  lookups: ClosetLookups,
  facet: 'group' | 'brand' | 'occasion' | 'season',
): Map<string, number> {
  const rest = filterItems(items, { ...search, [facet]: undefined }, lookups)
  const counts = new Map<string, number>()
  const bump = (key: string) => counts.set(key, (counts.get(key) ?? 0) + 1)
  if (facet === 'group') {
    for (const item of rest) {
      const group = lookups.categories.get(item.categoryId)?.group
      if (group) bump(group)
    }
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
  listFilterKeys.reduce((count, key) => count + (search[key]?.length ?? 0), 0) +
  (search.noPhoto ? 1 : 0)

export const groupLabel = (group: Category['group']) => groupLabels[group]
