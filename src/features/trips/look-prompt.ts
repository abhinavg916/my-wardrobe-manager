import type { Item, Outfit, Trip, TripDay, TripLook } from '#shared/model/schema.ts'
import { idealItems } from '#shared/scores/ideal-look.ts'
import { formatDate, formatDateRange, formatWeekday } from '@/lib/format'
import type { ClosetData } from '@/common/closet-data'
import type { CollagePanel } from '@/common/image-prompt'
import { collagePrompt, photoPrompt, pieceLine, productPagesNote } from '@/common/image-prompt'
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

function lookHeading(row: TripDay, look: TripLook) {
  return [`${formatWeekday(row.date)} ${Number(row.date.slice(8))}`, look.label, row.dressCode]
    .filter(Boolean)
    .join(' · ')
}

function panelsOf(
  looks: readonly { row: TripDay; look: TripLook }[],
  data: ClosetData,
): CollagePanel[] {
  return looks.flatMap(({ row, look }) => {
    const outfit = lookOutfit(look.outfitId, data)
    return outfit ? [{ heading: lookHeading(row, look), items: outfitItems(outfit, data) }] : []
  })
}

type ComparisonRow = { heading: string; closet: readonly Item[]; ideal: readonly Item[] }

function comparisonRows(
  looks: readonly { row: TripDay; look: TripLook }[],
  data: ClosetData,
): ComparisonRow[] {
  return looks.flatMap(({ row, look }, index) => {
    const outfit = lookOutfit(look.outfitId, data)
    const closet = outfit ? outfitItems(outfit, data) : []
    const ideal = look.ideal ? idealItems(look.ideal, data.categories, `prompt-${index}`) : []
    return closet.length > 0 || ideal.length > 0
      ? [{ heading: lookHeading(row, look), closet, ideal }]
      : []
  })
}

function sideLines(label: string, items: readonly Item[], data: ClosetData) {
  return [
    label,
    ...(items.length > 0
      ? items.map((item, index) => pieceLine(item, data, index))
      : ['(nothing picked yet: leave this panel empty, with its caption)']),
  ]
}

function comparisonPrompt(subject: string, rows: readonly ComparisonRow[], data: ClosetData) {
  const lines = [
    `Create one image: a clean fashion lookbook collage comparing ${rows.length} ${rows.length === 1 ? 'look' : 'looks'} for ${subject}.`,
    'Lay it out in two columns with one row per look, in the order below: on the left the outfit from his own closet, on the right what a top menswear stylist would put him in for the same plan with no budget. Show the same man in every panel, head to toe, with a small caption under each panel giving the row heading exactly as written, followed by “His closet” or “Stylist’s pick”.',
  ]
  rows.forEach((row, index) => {
    lines.push(
      '',
      `Row ${index + 1} — ${row.heading}`,
      ...sideLines('Left, his closet:', row.closet, data),
      ...sideLines('Right, stylist’s pick:', row.ideal, data),
    )
  })
  const pagesNote = productPagesNote(rows.flatMap((row) => row.closet))
  if (pagesNote) lines.push('', pagesNote)
  lines.push(
    '',
    'Style: consistent model, lighting and neutral backdrop across all panels, editorial menswear photography in natural light, every piece true to its colour, fit and fabric, brand pieces without visible logos, no watermarks or text beyond the captions.',
  )
  return lines.join('\n')
}

const hasIdeals = (looks: readonly { look: TripLook }[]) =>
  looks.some(({ look }) => look.ideal !== undefined)

export function tripPrompt(trip: Trip, data: ClosetData) {
  const { start, end } = tripDates(trip)
  const dates = start && end ? ` (${formatDateRange(start, end)})` : ''
  const looks = trip.days.flatMap((row) => row.looks.map((look) => ({ row, look })))
  const subject = `a menswear trip${trip.destination ? ` to ${trip.destination}` : ''}${dates}`
  return hasIdeals(looks)
    ? comparisonPrompt(subject, comparisonRows(looks, data), data)
    : collagePrompt(subject, panelsOf(looks, data), data)
}

export function dayPrompt(trip: Trip, day: TripDate, data: ClosetData) {
  const where = trip.destination ? ` in ${trip.destination}` : ''
  const places = day.rows.flatMap((row) => (row.places ? [row.places] : [])).join('; ')
  const subject = `one day${where}, ${formatWeekday(day.date)} ${formatDate(day.date)}`
  return [
    hasIdeals(day.looks)
      ? comparisonPrompt(subject, comparisonRows(day.looks, data), data)
      : collagePrompt(subject, panelsOf(day.looks, data), data),
    places && `\nSetting for the day: ${places}.`,
  ]
    .filter(Boolean)
    .join('\n')
}
