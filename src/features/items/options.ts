import type { Item, Occasion } from '#shared/schema.ts'
import type { Option } from '@/components/ui/option'
import { commonMaterials, groupLabels } from './labels'
import type { ClosetLookups } from './search'
import { occasionLabel } from './search'
import type { ClosetData } from './use-closet-data'

export function categoryOptions(data: Pick<ClosetData, 'categories'>): Option[] {
  return data.categories.map((category) => ({
    value: category.id,
    label: category.name,
    group: groupLabels[category.group],
  }))
}

export function brandOptions(data: Pick<ClosetData, 'brands'>): Option[] {
  return [...data.brands]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((brand) => ({ value: brand.id, label: brand.name }))
}

export function sortOccasions(occasions: readonly Occasion[]): Occasion[] {
  const parents = occasions
    .filter((occasion) => !occasion.parentId)
    .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name))
  return parents.flatMap((parent) => [
    parent,
    ...occasions
      .filter((occasion) => occasion.parentId === parent.id)
      .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name)),
  ])
}

export function occasionOptions(
  data: Pick<ClosetData, 'occasions'> & { lookups: ClosetLookups },
): Option[] {
  return sortOccasions(data.occasions).map((occasion) => ({
    value: occasion.id,
    label: occasionLabel(occasion, data.lookups),
  }))
}

function distinctValues(items: readonly Item[], pick: (item: Item) => readonly string[]) {
  return [...new Set(items.flatMap(pick))].sort((a, b) => a.localeCompare(b))
}

const toOption = (value: string): Option => ({ value, label: value })

export function materialOptions(items: readonly Item[]): Option[] {
  return [...new Set([...commonMaterials, ...distinctValues(items, (item) => item.materials)])]
    .sort((a, b) => a.localeCompare(b))
    .map(toOption)
}

export function tagOptions(items: readonly Item[]): Option[] {
  return distinctValues(items, (item) => item.tags).map(toOption)
}

export function usedValues(items: readonly Item[], pick: (item: Item) => readonly string[]) {
  return distinctValues(items, pick)
}
