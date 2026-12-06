import * as z from 'zod'
import type { Outfit, Trip, TripDay, TripLook } from '#shared/model/schema.ts'
import { DensityParamSchema } from '@/common/density'
import type { ClosetData } from '@/common/closet-data'

export const tripSearchSchema = z.object({ density: DensityParamSchema })

export const tripsSearchSchema = z.object({
  open: z.enum(['new']).optional().catch(undefined),
})

export function tripDates(trip: Pick<Trip, 'days'>) {
  const dates = trip.days.map((day) => day.date).sort()
  return { start: dates[0], end: dates[dates.length - 1], count: new Set(dates).size }
}

export const tripLooks = (trip: Pick<Trip, 'days'>) => trip.days.flatMap((day) => day.looks)

export function lookOutfit(outfitId: string | undefined, data: Pick<ClosetData, 'outfits'>) {
  return outfitId ? data.outfits.find((outfit) => outfit.id === outfitId) : undefined
}

export function tripOutfits(trip: Pick<Trip, 'days'>, data: Pick<ClosetData, 'outfits'>) {
  const outfits = new Map<string, Outfit>()
  for (const look of tripLooks(trip)) {
    const outfit = lookOutfit(look.outfitId, data)
    if (outfit) outfits.set(outfit.id, outfit)
  }
  return [...outfits.values()]
}

export type TripDate = {
  date: string
  rows: TripDay[]
  looks: { row: TripDay; look: TripLook }[]
}

export function tripDays(trip: Pick<Trip, 'days'>): TripDate[] {
  const groups: TripDate[] = []
  for (const row of trip.days) {
    const last = groups[groups.length - 1]
    const group = last?.date === row.date ? last : { date: row.date, rows: [], looks: [] }
    if (group !== last) groups.push(group)
    group.rows.push(row)
    group.looks.push(...row.looks.map((look) => ({ row, look })))
  }
  return groups
}
