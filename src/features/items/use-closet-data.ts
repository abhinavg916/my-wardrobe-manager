import type { QueryClient } from '@tanstack/react-query'
import { useSuspenseQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import { buildWearIndex, sortCategories } from '#shared/stats.ts'
import {
  brandsQuery,
  categoriesQuery,
  itemsQuery,
  occasionsQuery,
  outfitsQuery,
  wearLogsQuery,
} from '@/lib/api/queries'
import { usePendingDeletes } from './pending-deletes'
import { buildLookups } from './search'

export function useClosetData() {
  const { data: allItems } = useSuspenseQuery(itemsQuery)
  const pending = usePendingDeletes()
  const items = useMemo(
    () => (pending.size ? allItems.filter((item) => !pending.has(item.id)) : allItems),
    [allItems, pending],
  )
  const { data: categories } = useSuspenseQuery(categoriesQuery)
  const { data: brands } = useSuspenseQuery(brandsQuery)
  const { data: occasions } = useSuspenseQuery(occasionsQuery)
  const { data: outfits } = useSuspenseQuery(outfitsQuery)
  const { data: wearLogs } = useSuspenseQuery(wearLogsQuery)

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
