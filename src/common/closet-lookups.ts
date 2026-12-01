import type { Brand, Category, Item, Occasion } from '#shared/model/schema.ts'
import { colorFamilyLabels } from './labels'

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
