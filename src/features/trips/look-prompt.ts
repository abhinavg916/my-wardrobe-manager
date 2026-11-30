import type { Item, Outfit, Trip, TripDay, TripLook } from '#shared/schema.ts'
import { formatDate, formatDateRange, formatWeekday } from '@/lib/format'
import { colorFamilyLabels, fitLabels } from '../items/labels'
import type { ClosetData } from '../items/use-closet-data'
import { outfitItems } from '../outfits/outfit-utils'
import type { TripDate } from './trip-utils'
import { lookOutfit, tripDates } from './trip-utils'

function pieceLine(item: Item, data: ClosetData, index: number) {
  const brand = item.brandId ? data.lookups.brands.get(item.brandId)?.name : undefined
  const category = data.lookups.categories.get(item.categoryId)?.name ?? 'Piece'
  const product = [brand, item.productName ?? item.name].filter(Boolean).join(' – ')
  const article = item.articleNo ? ` (article no. ${item.articleNo})` : ''
  const colours = item.colors
    .map((color) => color.name ?? colorFamilyLabels[color.family])
    .join(' / ')
  const details = [
    colours && `colour: ${colours}`,
    item.fit && `${fitLabels[item.fit].toLowerCase()} fit`,
    item.materials.length > 0 && item.materials.join(', '),
  ]
    .filter(Boolean)
    .join('; ')
  return `${index + 1}. ${category}: ${product}${article}${details ? ` — ${details}` : ''}`
}

type LookPromptInput = {
  trip: Trip
  day: TripDay
  look: TripLook
  outfit: Outfit
  data: ClosetData
}

export function lookPrompt({ trip, day, look, outfit, data }: LookPromptInput) {
  const when = `${formatWeekday(day.date)} ${formatDate(day.date)}${day.label ? `, ${day.label.toLowerCase()}` : ''}`
  const lines: (string | false | undefined)[] = [
    `Create a photorealistic, full-length fashion photo of a man wearing the outfit below${trip.destination ? ` in ${trip.destination}` : ''}.`,
    '',
    `Occasion: ${[look.label, day.dressCode].filter(Boolean).join(' · ')} (${when}).`,
    day.places && `Setting: ${day.places}.`,
    day.vibe && `Mood: ${day.vibe}.`,
    '',
    'Outfit (show every piece exactly as described, true to its colour, fit and fabric):',
    ...outfitItems(outfit, data).map((item, index) => pieceLine(item, data, index)),
    look.notes && '',
    look.notes && `Styling: ${look.notes}`,
    '',
    'Style: editorial menswear photography in natural light, head-to-toe framing so the shoes are visible, no text, watermarks or extra logos.',
  ]
  return lines.filter((line): line is string => typeof line === 'string').join('\n')
}

type Panel = { day: TripDay; look: TripLook; outfit: Outfit }

function collagePrompt(subject: string, panels: readonly Panel[], data: ClosetData) {
  const lines = [
    `Create one image: a clean fashion lookbook collage of ${panels.length} ${panels.length === 1 ? 'outfit' : 'outfits'} for ${subject}.`,
    'Lay the panels out in a grid in the order below. In each panel, show the same man wearing the full outfit head to toe, with a small caption under it giving the day and occasion exactly as written in the panel heading.',
  ]
  panels.forEach(({ day, look, outfit }, index) => {
    const heading = [
      `${formatWeekday(day.date)} ${Number(day.date.slice(8))}`,
      look.label,
      day.dressCode,
    ]
      .filter(Boolean)
      .join(' · ')
    lines.push(
      '',
      `Panel ${index + 1} — ${heading}`,
      ...outfitItems(outfit, data).map((item, itemIndex) => pieceLine(item, data, itemIndex)),
    )
  })
  lines.push(
    '',
    'Style: consistent model, lighting and neutral backdrop across all panels, editorial menswear photography in natural light, every piece true to its colour, fit and fabric, no watermarks or extra logos.',
  )
  return lines.join('\n')
}

function panelsOf(looks: readonly { row: TripDay; look: TripLook }[], data: ClosetData): Panel[] {
  return looks.flatMap(({ row, look }) => {
    const outfit = lookOutfit(look.outfitId, data)
    return outfit ? [{ day: row, look, outfit }] : []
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
