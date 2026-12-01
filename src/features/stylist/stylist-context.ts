import { useMemo } from 'react'
import * as z from 'zod'
import { toLocalIsoDate } from '#shared/calendar/dates.ts'
import { IsoDateSchema, WeatherSchema } from '#shared/model/schema.ts'
import type { StylistContext } from '#shared/stylist/context.ts'
import type { ClosetData } from '../items/use-closet-data'

export const stylistSearchSchema = z.object({
  week: IsoDateSchema.optional().catch(undefined),
  day: IsoDateSchema.optional().catch(undefined),
  wishlist: z.boolean().optional().catch(undefined),
  weather: WeatherSchema.optional().catch(undefined),
  seed: z.int().min(1).optional().catch(undefined),
})

export type StylistSearch = z.infer<typeof stylistSearchSchema>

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
