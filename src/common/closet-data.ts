import type { QueryClient } from '@tanstack/react-query'
import { useSuspenseQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import { buildWearIndex, sortCategories } from '#shared/stats/wear-stats.ts'
import {
  brandsQuery,
  categoriesQuery,
  itemsQuery,
  occasionsQuery,
  outfitsQuery,
  wearLogsQuery,
} from '@/lib/api/queries'
import { usePendingDeletes } from '@/lib/pending-deletes'
import { buildLookups } from './closet-lookups'

function withoutPending<T extends { id: string }>(list: T[], pending: ReadonlySet<string>) {
  return pending.size ? list.filter((entry) => !pending.has(entry.id)) : list
}

export function useClosetData() {
  const pending = usePendingDeletes()

  const { data: allItems } = useSuspenseQuery(itemsQuery)
  const { data: allCategories } = useSuspenseQuery(categoriesQuery)
  const { data: allBrands } = useSuspenseQuery(brandsQuery)
  const { data: allOccasions } = useSuspenseQuery(occasionsQuery)
  const { data: allOutfits } = useSuspenseQuery(outfitsQuery)
  const { data: allWearLogs } = useSuspenseQuery(wearLogsQuery)

  const items = useMemo(() => withoutPending(allItems, pending), [allItems, pending])
  const categories = useMemo(() => withoutPending(allCategories, pending), [allCategories, pending])
  const brands = useMemo(() => withoutPending(allBrands, pending), [allBrands, pending])
  const occasions = useMemo(() => withoutPending(allOccasions, pending), [allOccasions, pending])
  const outfits = useMemo(() => withoutPending(allOutfits, pending), [allOutfits, pending])
  const wearLogs = useMemo(() => withoutPending(allWearLogs, pending), [allWearLogs, pending])

  const lookups = useMemo(
    () => buildLookups(categories, brands, occasions),
    [categories, brands, occasions],
  )
  const wearIndex = useMemo(() => buildWearIndex(wearLogs), [wearLogs])
  const sortedCategories = useMemo(() => sortCategories(categories), [categories])

  return {
    items,
    categories: sortedCategories,
    brands,
    occasions,
    outfits,
    wearLogs,
    lookups,
    wearIndex,
  }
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
