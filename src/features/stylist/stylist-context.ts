import { useMemo } from 'react'
import * as z from 'zod'
import { toLocalIsoDate } from '#shared/dates.ts'
import { WeatherSchema } from '#shared/schema.ts'
import type { StylistContext } from '#shared/stylist.ts'
import type { ClosetData } from '../items/use-closet-data'

export const stylistSearchSchema = z.object({
  occasion: z.string().optional().catch(undefined),
  weather: WeatherSchema.optional().catch(undefined),
  wishlist: z.boolean().optional().catch(undefined),
  seed: z.int().min(1).optional().catch(undefined),
})

export type StylistSearch = z.infer<typeof stylistSearchSchema>

export function seedForDay(isoDate: string) {
  let hash = 0
  for (const char of isoDate) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return hash || 1
}

export function useStylistContext(data: ClosetData): StylistContext {
  const today = toLocalIsoDate()
  return useMemo(
    () => ({
      items: data.items,
      categories: data.categories,
      occasions: data.occasions,
      outfits: data.outfits,
      wearLogs: data.wearLogs,
      index: data.wearIndex,
      today,
    }),
    [data, today],
  )
}
