import type { Item, Outfit, Trip, TripDay, TripLook } from '#shared/model/schema.ts'
import { formatDate, formatDateRange, formatWeekday } from '@/lib/format'
import type { ClosetData } from '@/common/closet-data'
import type { CollagePanel } from '@/common/image-prompt'
import { collagePrompt, photoPrompt } from '@/common/image-prompt'
import { outfitItems } from '@/common/outfit-items'
import type { TripDate } from './trip-utils'
import { lookOutfit, tripDates } from './trip-utils'

type LookPromptInput = {
  trip: Trip
  day: TripDay
  look: TripLook
  outfit: Outfit
  data: ClosetData
}

export function lookPrompt({ trip, day, look, outfit, data }: LookPromptInput) {
  const when = `${formatWeekday(day.date)} ${formatDate(day.date)}${day.label ? `, ${day.label.toLowerCase()}` : ''}`
  return photoPrompt({
    occasion: `${[look.label, day.dressCode].filter(Boolean).join(' · ')} (${when})`,
    items: outfitItems(outfit, data),
    data,
    place: trip.destination,
    setting: day.places,
    mood: day.vibe,
    styling: look.notes,
  })
}

export function idealPrompt({
  trip,
  day,
  look,
  items,
  data,
}: Omit<LookPromptInput, 'outfit'> & { items: readonly Item[] }) {
  const when = `${formatWeekday(day.date)} ${formatDate(day.date)}${day.label ? `, ${day.label.toLowerCase()}` : ''}`
  return photoPrompt({
    occasion: `${[look.label, day.dressCode].filter(Boolean).join(' · ')} (${when}), dressed by a top menswear stylist with no budget`,
    items,
    data,
    place: trip.destination,
    setting: day.places,
    mood: day.vibe,
    styling: look.ideal?.notes,
  })
}

function panelsOf(
  looks: readonly { row: TripDay; look: TripLook }[],
  data: ClosetData,
): CollagePanel[] {
  return looks.flatMap(({ row, look }) => {
    const outfit = lookOutfit(look.outfitId, data)
    if (!outfit) return []
    const heading = [
      `${formatWeekday(row.date)} ${Number(row.date.slice(8))}`,
      look.label,
      row.dressCode,
    ]
      .filter(Boolean)
      .join(' · ')
    return [{ heading, items: outfitItems(outfit, data) }]
  })
}

export function tripPrompt(trip: Trip, data: ClosetData) {
  const { start, end } = tripDates(trip)
  const dates = start && end ? ` (${formatDateRange(start, end)})` : ''
  const looks = trip.days.flatMap((row) => row.looks.map((look) => ({ row, look })))
  return collagePrompt(
    `a menswear trip${trip.destination ? ` to ${trip.destination}` : ''}${dates}`,
    panelsOf(looks, data),
    data,
  )
}

export function dayPrompt(trip: Trip, day: TripDate, data: ClosetData) {
  const where = trip.destination ? ` in ${trip.destination}` : ''
  const places = day.rows.flatMap((row) => (row.places ? [row.places] : [])).join('; ')
  return [
    collagePrompt(
      `one day${where}, ${formatWeekday(day.date)} ${formatDate(day.date)}`,
      panelsOf(day.looks, data),
      data,
    ),
    places && `\nSetting for the day: ${places}.`,
  ]
    .filter(Boolean)
    .join('\n')
}
