import { useSuspenseQuery } from '@tanstack/react-query'
import type { Feedback, Item, Trip, TripLook } from '#shared/model/schema.ts'
import { idealItems } from '#shared/scores/ideal-look.ts'
import { itemScorer } from '#shared/scores/look-score.ts'
import type { Score } from '#shared/scores/score.ts'
import type { StylistContext } from '#shared/stylist/context.ts'
import type { ClosetData } from '@/common/closet-data'
import { useStylistContext } from '@/common/stylist-context'
import { feedbackQuery } from '@/lib/api/queries'
import { resultPer } from '@/lib/memo'
import { tripLookInputs } from './use-trip-scores'

export type IdealLookView = { items: Item[]; score: Score }

const idealLooksOf = resultPer(
  (trip: Trip, data: ClosetData, ctx: StylistContext, feedback: readonly Feedback[]) => {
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
  },
)

export function useIdealLooks(trip: Trip, data: ClosetData) {
  const ctx = useStylistContext(data)
  const { data: feedback } = useSuspenseQuery(feedbackQuery)
  return idealLooksOf(trip, data, ctx, feedback)
}
