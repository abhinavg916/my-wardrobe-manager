import type { Item, Occasion } from '#shared/model/schema.ts'
import { toLocalIsoMonth } from '#shared/calendar/dates.ts'
import type { Option } from '@/components/ui/option'
import { commonMaterials, groupLabels } from './labels'
import type { ClosetLookups } from './closet-lookups'
import { occasionLabel } from './closet-lookups'
import type { ClosetData } from './closet-data'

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

const PURCHASE_YEARS = 10
const monthYearLabel = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' })

export function purchaseMonthOptions(selected?: string, today = new Date()): Option[] {
  const monthCount = (PURCHASE_YEARS - 1) * 12 + today.getMonth() + 1
  const options: Option[] = Array.from({ length: monthCount }, (_, monthsBack) => {
    const month = new Date(today.getFullYear(), today.getMonth() - monthsBack, 1)
    return {
      value: toLocalIsoMonth(month),
      label: monthYearLabel.format(month),
      group: String(month.getFullYear()),
    }
  })
  if (selected && !options.some((option) => option.value === selected)) {
    const [year = 1970, month = 1] = selected.split('-').map(Number)
    const date = new Date(year, month - 1, 1)
    options.push({ value: selected, label: monthYearLabel.format(date), group: String(year) })
  }
  return options
}
