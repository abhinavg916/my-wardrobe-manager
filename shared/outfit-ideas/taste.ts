/**
 * Taste from feedback, the rule-based first step of learning the owner's taste
 * (product/learning-suggestions.md): a skipped look never comes back, and pieces and pairs from
 * saved or worn looks rank higher while those from skipped looks rank lower.
 */
import type { Feedback } from '../model/schema.ts'
import type { GarmentProfile } from '../stylist/garment.ts'
import { piece } from '../stylist/garment.ts'
import type { LookPieces } from '../stylist/look-search.ts'
import type { LookReason } from '../stylist/scoring.ts'
import { allPieces } from './tags.ts'

export type Taste = {
  items: Map<string, number>
  pairs: Map<string, number>
  skipped: (readonly string[])[]
}

const VERDICT_WEIGHTS: Record<Feedback['verdict'], number> = { saved: 1, worn: 1.5, skipped: -1 }
const pairKey = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`)

export function tasteOf(feedback: readonly Feedback[]): Taste {
  const taste: Taste = { items: new Map(), pairs: new Map(), skipped: [] }
  for (const entry of feedback) {
    const weight = VERDICT_WEIGHTS[entry.verdict]
    if (entry.verdict === 'skipped') taste.skipped.push(entry.itemIds)
    entry.itemIds.forEach((id, index) => {
      taste.items.set(id, (taste.items.get(id) ?? 0) + weight)
      for (const other of entry.itemIds.slice(index + 1)) {
        const key = pairKey(id, other)
        taste.pairs.set(key, (taste.pairs.get(key) ?? 0) + weight)
      }
    })
  }
  return taste
}

export const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value))

export function tasteNote(look: LookPieces, taste: Taste): LookReason | undefined {
  const pieces = allPieces(look)
  let total = 0
  let liked: [GarmentProfile, GarmentProfile, number] | undefined
  let disliked: [GarmentProfile, GarmentProfile, number] | undefined
  for (let i = 0; i < pieces.length; i++) {
    for (let j = i + 1; j < pieces.length; j++) {
      const a = pieces[i]
      const b = pieces[j]
      if (!a || !b) continue
      const weight = taste.pairs.get(pairKey(a.item.id, b.item.id)) ?? 0
      total += weight
      if (weight > (liked?.[2] ?? 0)) liked = [a, b, weight]
      if (weight < (disliked?.[2] ?? 0)) disliked = [a, b, weight]
    }
  }
  if (total > 0 && liked)
    return {
      parameter: 'history',
      score: Math.min(0.3 * total, 0.9),
      text: `You've liked ${piece(liked[0])} with ${piece(liked[1])} before`,
    }
  if (total < 0 && disliked)
    return {
      parameter: 'history',
      score: Math.max(0.3 * total, -0.9),
      text: `You skipped a look with ${piece(disliked[0])} and ${piece(disliked[1])}`,
    }
  return undefined
}
