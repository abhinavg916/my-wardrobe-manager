/** Indian seasons by calendar date, and the days around a change where two seasons blend. */
import { addDays } from './dates.ts'
import type { Season } from '../model/schema.ts'

/** Month (January first) → season: spring Feb–Mar, summer Apr–Jun, monsoon Jul–Sep, autumn Oct–Nov, winter Dec–Jan. */
const MONTH_SEASONS: readonly Season[] = [
  'winter',
  'spring',
  'spring',
  'summer',
  'summer',
  'summer',
  'monsoon',
  'monsoon',
  'monsoon',
  'autumn',
  'autumn',
  'winter',
]

export function seasonOf(date: string): Season {
  return MONTH_SEASONS[Number(date.slice(5, 7)) - 1] ?? 'winter'
}

/**
 * Weather doesn't change on the 1st of the month: within this many days of a season change,
 * pieces made for the season next door still work.
 */
const BLEND_DAYS = 7

/** The neighbouring season when `date` is within a week of a change, otherwise undefined. */
export function blendSeason(date: string): Season | undefined {
  const season = seasonOf(date)
  const before = seasonOf(addDays(date, -BLEND_DAYS))
  if (before !== season) return before
  const after = seasonOf(addDays(date, BLEND_DAYS))
  return after === season ? undefined : after
}
