import { toLocalIsoDate } from '#shared/calendar/dates.ts'
import type { Outfit, WearLog } from '#shared/model/schema.ts'
import { WearLogInputSchema } from '#shared/model/schema.ts'
import { isOwned } from '#shared/stats/wear-stats.ts'
import type { ClosetData } from '../items/use-closet-data'
import { outfitItems, outfitTitle } from '../outfits/outfit-utils'

export const logFormSchema = WearLogInputSchema.refine((input) => input.date <= toLocalIsoDate(), {
  path: ['date'],
  message: "You can't log a day that hasn't happened yet",
})

export function isLoggable(outfit: Outfit, data: ClosetData) {
  const items = outfitItems(outfit, data)
  return items.length > 0 && items.every(isOwned)
}

export function logCandidates(data: ClosetData, keep: readonly string[] = []) {
  return data.items.filter((item) => isOwned(item) || keep.includes(item.id))
}

export function logLabel(log: Pick<WearLog, 'itemIds' | 'outfitId'>, data: ClosetData) {
  const outfit = log.outfitId ? data.outfits.find((entry) => entry.id === log.outfitId) : undefined
  if (outfit) return outfitTitle(outfit)
  return outfitItems(log, data)
    .map((item) => item.name)
    .join(', ')
}
