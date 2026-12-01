/**
 * Better looks for a trip: for every look, the stylist searches the closet and the wishlist for
 * the day's occasion again and proposes the best combination when it scores clearly higher than
 * the current outfit (by MIN_GAIN out of 10), or any good combination when the look has no
 * outfit yet. It reruns whenever the catalogue changes, so a new purchase or wishlist piece can
 * lift a trip.
 *
 * A proposal keeps what the trip needs: every activity the look or its day's places mention
 * (water, trail, venue) must be dressed at least as well as before, a top never repeats a top
 * another look wears or is proposed (so each proposal can be taken on its own), and the look's
 * own cap and sunglasses stay. Proposals are never applied on their own: the owner picks them, because trip
 * notes often refer to the chosen pieces.
 */
import type { Feedback, Weather } from '../model/schema.ts'
import type { StylistContext } from '../stylist/context.ts'
import { profileLookup } from '../stylist/context.ts'
import { searchLooks } from '../stylist/look-search.ts'
import { lookScorer, occasionOf } from './look-score.ts'
import type { Score } from './score.ts'
import type { TripLookInput } from './trip-score.ts'
import { activitiesOf, activityFit } from './trip-score.ts'

/** A proposal has to beat the current look by this much (out of 10) to be worth a change. */
export const MIN_GAIN = 0.5
/** Candidates from the stylist's search that get the full look score. */
const CANDIDATES = 40

export type LookUpgrade = {
  key: string
  /** The proposed outfit's pieces, the look's accessories included. */
  itemIds: string[]
  /** The current look's score; absent when it has no outfit yet. */
  from?: Score
  to: Score
  gain: number
}

export function tripUpgrades(
  ctx: StylistContext,
  feedback: readonly Feedback[],
  looks: readonly TripLookInput[],
  climate?: Weather,
): Map<string, LookUpgrade> {
  const scoreOf = lookScorer(ctx, feedback)
  const profileOf = profileLookup(ctx.categories)
  const byId = new Map(ctx.items.map((item) => [item.id, item]))
  const piecesOf = (ids: readonly string[] = []) =>
    ids.flatMap((id) => {
      const item = byId.get(id)
      return item ? [profileOf(item)] : []
    })
  const topsOf = (ids?: readonly string[]) =>
    new Set(
      piecesOf(ids)
        .filter((p) => p.slot === 'top')
        .map((p) => p.item.id),
    )

  // Tops already taken: what every look wears now, plus what earlier proposals bring in.
  const tops = new Map(looks.map((look) => [look.key, topsOf(look.itemIds)]))
  const proposed = new Map<string, Set<string>>()
  const upgrades = new Map<string, LookUpgrade>()

  for (const look of looks) {
    const text = look.text.toLowerCase()
    const context = { date: look.date, text, climate }
    const current = look.itemIds ? scoreOf(look.itemIds, context) : undefined
    const activities = [
      ...new Set([...activitiesOf(text), ...activitiesOf((look.places ?? '').toLowerCase())]),
    ]
    const currentPieces = piecesOf(look.itemIds)
    const keepsUp = (pieces: typeof currentPieces) =>
      activities.every(
        (activity) =>
          activityFit(pieces, activity) >=
          (look.itemIds ? activityFit(currentPieces, activity) : 0.6),
      )
    const elsewhere = new Set(
      [...tops, ...proposed].filter(([key]) => key !== look.key).flatMap(([, ids]) => [...ids]),
    )
    const occasion = occasionOf(text)
    const found = searchLooks(
      ctx,
      {
        date: look.date,
        type: occasion.type,
        occasions: occasion.occasions,
        weather: climate,
        includeWishlist: true,
        seed: 1,
      },
      CANDIDATES,
    )

    let best: { itemIds: string[]; score: Score } | undefined
    for (const candidate of found.looks) {
      const pieces = piecesOf(candidate.itemIds)
      if (pieces.some((p) => p.slot === 'top' && elsewhere.has(p.item.id))) continue
      if (!keepsUp(pieces)) continue
      const score = scoreOf(candidate.itemIds, context)
      if (!best || score.value > best.score.value) best = { itemIds: candidate.itemIds, score }
    }
    if (!best) continue
    const gain = Math.round((best.score.value - (current?.value ?? 0)) * 10) / 10
    if (current && gain < MIN_GAIN) continue

    const accessories = currentPieces.filter((p) => p.slot === 'accessory').map((p) => p.item.id)
    const itemIds = [...best.itemIds, ...accessories.filter((id) => !best.itemIds.includes(id))]
    upgrades.set(look.key, { key: look.key, itemIds, from: current, to: best.score, gain })
    proposed.set(look.key, topsOf(itemIds))
  }
  return upgrades
}
