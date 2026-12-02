import { useSuspenseQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import type { Item, Trip, TripLook } from '#shared/model/schema.ts'
import { idealItems } from '#shared/scores/ideal-look.ts'
import { itemScorer } from '#shared/scores/look-score.ts'
import type { Score } from '#shared/scores/score.ts'
import type { ClosetData } from '@/common/closet-data'
import { useStylistContext } from '@/common/stylist-context'
import { feedbackQuery } from '@/lib/api/queries'
import { tripLookInputs } from './use-trip-scores'

export type IdealLookView = { items: Item[]; score: Score }

export function useIdealLooks(trip: Trip, data: ClosetData) {
  const ctx = useStylistContext(data)
  const { data: feedback } = useSuspenseQuery(feedbackQuery)
  return useMemo(() => {
    const score = itemScorer(ctx, feedback)
    const { keys, inputs } = tripLookInputs(trip, data)
    const byKey = new Map(inputs.map((input) => [input.key, input]))
    const looks = new Map<TripLook, IdealLookView>()
    for (const row of trip.days) {
      for (const look of row.looks) {
        const key = keys.get(look)
        const input = key === undefined ? undefined : byKey.get(key)
        if (!look.ideal || !key || !input) continue
        const items = idealItems(look.ideal, data.categories, `${trip.id}-${key}`)
        looks.set(look, {
          items,
          score: score(
            items,
            { date: input.date, text: input.text, climate: trip.climate },
            { curated: true },
          ),
        })
      }
    }
    return (look: TripLook) => looks.get(look)
  }, [trip, data, ctx, feedback])
}
