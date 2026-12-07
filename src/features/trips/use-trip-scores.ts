import { useSuspenseQuery } from '@tanstack/react-query'
import type { Feedback, Trip, TripLook } from '#shared/model/schema.ts'
import type { Score } from '#shared/scores/score.ts'
import type { TripLookInput } from '#shared/scores/trip-score.ts'
import { scoreTrip } from '#shared/scores/trip-score.ts'
import type { StylistContext } from '#shared/stylist/context.ts'
import type { ClosetData } from '@/common/closet-data'
import { useStylistContext } from '@/common/stylist-context'
import { feedbackQuery } from '@/lib/api/queries'
import { resultPer } from '@/lib/memo'
import { lookOutfit } from './trip-utils'

export type TripScores = {
  trip: Score
  day: (date: string) => Score | undefined
  look: (look: TripLook) => Score | undefined
}

export function tripLookInputs(trip: Trip, data: ClosetData) {
  const keys = new Map<TripLook, string>()
  const inputs: TripLookInput[] = []
  trip.days.forEach((row, rowIndex) => {
    row.looks.forEach((look, lookIndex) => {
      const key = `${rowIndex}:${lookIndex}`
      keys.set(look, key)
      const describesLook = Boolean(row.label) || row.looks.length === 1
      inputs.push({
        key,
        date: row.date,
        text: [row.label, look.label, describesLook ? row.dressCode : undefined]
          .filter(Boolean)
          .join(' · '),
        places: row.looks.length === 1 ? row.places : undefined,
        itemIds: lookOutfit(look.outfitId, data)?.itemIds,
      })
    })
  })
  return { keys, inputs }
}

const scoresOf = resultPer(
  (
    trip: Trip,
    data: ClosetData,
    ctx: StylistContext,
    feedback: readonly Feedback[],
  ): TripScores => {
    const { keys, inputs } = tripLookInputs(trip, data)
    const scores = scoreTrip(ctx, feedback, inputs, trip.climate)
    return {
      trip: scores.trip,
      day: (date) => scores.days.get(date),
      look: (look) => {
        const key = keys.get(look)
        return key === undefined ? undefined : scores.looks.get(key)
      },
    }
  },
)

export function useTripScores(trip: Trip, data: ClosetData): TripScores {
  const ctx = useStylistContext(data)
  const { data: feedback } = useSuspenseQuery(feedbackQuery)
  return scoresOf(trip, data, ctx, feedback)
}
