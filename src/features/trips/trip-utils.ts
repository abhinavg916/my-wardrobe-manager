import { maxBy } from 'es-toolkit'
import * as z from 'zod'
import { daysBetween, toLocalIsoDate } from '#shared/calendar/dates.ts'
import type { Outfit, Trip, TripDay, TripLook } from '#shared/model/schema.ts'
import type { Score } from '#shared/scores/score.ts'
import type { ClosetData } from '@/common/closet-data'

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

export type TripStatus = { when: 'upcoming' | 'ongoing' | 'past'; label: string }

export function tripStatus(trip: Pick<Trip, 'days'>, today = toLocalIsoDate()): TripStatus {
  const { start, end, count } = tripDates(trip)
  if (!start || !end || end < today) return { when: 'past', label: 'Past' }
  if (start <= today) {
    return { when: 'ongoing', label: `Day ${daysBetween(start, today) + 1} of ${count}` }
  }
  const days = daysBetween(today, start)
  const label =
    days === 1 ? 'Tomorrow' : days <= 45 ? `In ${days} days` : `In ${Math.round(days / 7)} weeks`
  return { when: 'upcoming', label }
}

export const lookAnchor = (trip: Pick<Trip, 'days'>, row: TripDay, look: TripLook) =>
  `look-${trip.days.indexOf(row)}-${row.looks.indexOf(look)}`

const GENERIC_PARTS = new Set(['quality', 'taste'])

const sentenceCase = (name: string) =>
  /^[A-Z][a-z]/.test(name) && !/\s[A-Z]/.test(name)
    ? name.charAt(0).toLowerCase() + name.slice(1)
    : name

function listed(names: readonly string[]) {
  const [first, ...rest] = names
  if (!first) return ''
  const tail = rest.map(sentenceCase)
  const last = tail.pop()
  return last ? [first, ...tail].join(', ') + ` and ${last}` : first
}

export function lookNote(
  itemIds: readonly string[],
  score: Score | undefined,
  data: Pick<ClosetData, 'items'>,
) {
  const names = itemIds.flatMap((id) => data.items.find((item) => item.id === id)?.name ?? [])
  const telling = (score?.parts ?? []).filter(
    (part) => part.note && part.value !== undefined && !GENERIC_PARTS.has(part.key),
  )
  const reason = maxBy(telling, (part) => part.weight * (part.value ?? 0))?.note
  return [listed(names), reason]
    .filter(Boolean)
    .map((text) => text?.replace(/\.$/, ''))
    .join('. ')
    .concat('.')
}
