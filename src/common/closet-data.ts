import type { QueryClient } from '@tanstack/react-query'
import { useSuspenseQuery } from '@tanstack/react-query'
import type { Brand, Category, Item, Occasion, Outfit, WearLog } from '#shared/model/schema.ts'
import { buildWearIndex, sortCategories } from '#shared/stats/wear-stats.ts'
import {
  brandsQuery,
  categoriesQuery,
  itemsQuery,
  occasionsQuery,
  outfitsQuery,
  wearLogsQuery,
} from '@/lib/api/queries'
import { lastResult } from '@/lib/memo'
import { usePendingDeletes } from '@/lib/pending-deletes'
import { buildLookups } from './closet-lookups'

function withoutPending<T extends { id: string }>(list: T[], pending: ReadonlySet<string>) {
  return pending.size ? list.filter((entry) => !pending.has(entry.id)) : list
}

const visibleItems = lastResult(withoutPending<Item>)
const visibleCategories = lastResult(withoutPending<Category>)
const visibleBrands = lastResult(withoutPending<Brand>)
const visibleOccasions = lastResult(withoutPending<Occasion>)
const visibleOutfits = lastResult(withoutPending<Outfit>)
const visibleWearLogs = lastResult(withoutPending<WearLog>)
const lookupsFor = lastResult(buildLookups)
const wearIndexFor = lastResult(buildWearIndex)
const sortedCategoriesFor = lastResult(sortCategories)

const closetData = lastResult(
  (
    items: Item[],
    categories: Category[],
    brands: Brand[],
    occasions: Occasion[],
    outfits: Outfit[],
    wearLogs: WearLog[],
  ) => ({
    items,
    categories: sortedCategoriesFor(categories),
    brands,
    occasions,
    outfits,
    wearLogs,
    lookups: lookupsFor(categories, brands, occasions),
    wearIndex: wearIndexFor(wearLogs),
  }),
)

export function useClosetData() {
  const pending = usePendingDeletes()

  const { data: items } = useSuspenseQuery(itemsQuery)
  const { data: categories } = useSuspenseQuery(categoriesQuery)
  const { data: brands } = useSuspenseQuery(brandsQuery)
  const { data: occasions } = useSuspenseQuery(occasionsQuery)
  const { data: outfits } = useSuspenseQuery(outfitsQuery)
  const { data: wearLogs } = useSuspenseQuery(wearLogsQuery)

  return closetData(
    visibleItems(items, pending),
    visibleCategories(categories, pending),
    visibleBrands(brands, pending),
    visibleOccasions(occasions, pending),
    visibleOutfits(outfits, pending),
    visibleWearLogs(wearLogs, pending),
  )
}

export type ClosetData = ReturnType<typeof useClosetData>

export function loadClosetData(queryClient: QueryClient) {
  return Promise.all([
    queryClient.ensureQueryData(itemsQuery),
    queryClient.ensureQueryData(categoriesQuery),
    queryClient.ensureQueryData(brandsQuery),
    queryClient.ensureQueryData(occasionsQuery),
    queryClient.ensureQueryData(outfitsQuery),
    queryClient.ensureQueryData(wearLogsQuery),
  ])
}
