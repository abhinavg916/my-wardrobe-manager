import { toLocalIsoDate } from '#shared/calendar/dates.ts'
import type { StylistContext } from '#shared/stylist/context.ts'
import { lastResult } from '@/lib/memo'
import type { ClosetData } from './closet-data'

const stylistContext = lastResult((data: ClosetData, today: string): StylistContext => ({
  items: data.items,
  categories: data.categories,
  occasions: data.occasions,
  brands: data.brands,
  outfits: data.outfits,
  wearLogs: data.wearLogs,
  index: data.wearIndex,
  today,
}))

export function useStylistContext(data: ClosetData): StylistContext {
  return stylistContext(data, toLocalIsoDate())
}
