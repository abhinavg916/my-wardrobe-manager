import { useMemo } from 'react'
import { toLocalIsoDate } from '#shared/calendar/dates.ts'
import type { StylistContext } from '#shared/stylist/context.ts'
import type { ClosetData } from './closet-data'

export function useStylistContext(data: ClosetData): StylistContext {
  const today = toLocalIsoDate()
  return useMemo(
    () => ({
      items: data.items,
      categories: data.categories,
      occasions: data.occasions,
      brands: data.brands,
      outfits: data.outfits,
      wearLogs: data.wearLogs,
      index: data.wearIndex,
      today,
    }),
    [data, today],
  )
}
