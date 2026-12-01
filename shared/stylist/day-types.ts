/**
 * The kinds of day the stylist dresses for: weekday everyday or street looks, a weekend date night
 * and a party. Each has a mood, a dress level and the closet occasions that suit it.
 */
import type { Season, Weather } from '../model/schema.ts'
import type { GarmentProfile } from './garment.ts'

export const DAY_TYPES = ['everyday', 'street', 'date', 'party'] as const
export type DayType = (typeof DAY_TYPES)[number]

export const DAY_TYPE_LABELS: Record<DayType, string> = {
  everyday: 'Everyday',
  street: 'Street',
  date: 'Date night',
  party: 'Party',
}

export type DayStyle = {
  /** Occasion names (any case) that fit this kind of day; children count too. */
  occasions: readonly string[]
  /** Target dress level, 1 (gym) to 5 (formal). */
  formality: number
  evening: boolean
  /** 0..1: how well a piece fits the mood of the day. */
  vibe: (profile: GarmentProfile) => number
  /** Describes the pieces that set the mood. */
  mood: string
}

export const DAY_STYLES: Record<DayType, DayStyle> = {
  everyday: {
    occasions: ['everyday', 'casual', 'smart casual', 'weekend', 'travel'],
    formality: 2.6,
    evening: false,
    vibe: (p) => 0.6 * p.resort + 0.4 * (p.patterned ? 0.4 : 1) * (1 - Math.max(0, p.street - 0.7)),
    mood: 'easy, clean everyday',
  },
  street: {
    occasions: ['casual', 'weekend', 'everyday', 'travel'],
    formality: 2.1,
    evening: false,
    vibe: (p) => 0.8 * p.street + 0.2 * p.resort,
    mood: 'street',
  },
  date: {
    occasions: ['date', 'evening out', 'smart casual'],
    formality: 3.2,
    evening: true,
    vibe: (p) => 0.7 * p.evening + 0.3 * p.resort,
    mood: 'date-night',
  },
  party: {
    occasions: ['party', 'evening out', 'date'],
    formality: 3.3,
    evening: true,
    vibe: (p) => 0.85 * p.evening + 0.15 * p.street,
    mood: 'party',
  },
}

const WEEKDAY_PATTERNS: readonly (readonly DayType[])[] = [
  ['everyday', 'street', 'everyday', 'street', 'street'],
  ['street', 'everyday', 'street', 'everyday', 'street'],
  ['everyday', 'everyday', 'street', 'everyday', 'street'],
]

export function weekDayTypes(seed: number): DayType[] {
  const weekdays = WEEKDAY_PATTERNS[seed % WEEKDAY_PATTERNS.length] ?? WEEKDAY_PATTERNS[0] ?? []
  return [
    ...weekdays,
    ...(seed % 2 === 0 ? (['date', 'party'] as const) : (['party', 'date'] as const)),
  ]
}

/** A stable seed for a week, so the plan doesn't change from one day to the next. */
export function seedForWeek(weekStart: string) {
  let hash = 0
  for (const char of weekStart) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return hash || 1
}

export const WEATHER_SEASONS: Partial<Record<Weather, Season>> = {
  hot: 'summer',
  cold: 'winter',
  rainy: 'monsoon',
}

export const DAY_PHRASES: Record<DayType, string> = {
  everyday: 'an everyday look',
  street: 'a street look',
  date: 'a date night',
  party: 'a party',
}
