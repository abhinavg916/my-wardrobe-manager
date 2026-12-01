/**
 * "Goes well with" on the item page: pieces from the other slots that pair with one piece,
 * scored on saved and worn pairs, colour, pattern, shoes, the fabric map, dress level, shared
 * occasions and shared seasons.
 */
import { fabricPairing, layerPairing } from '../fabrics/fabric-map.ts'
import type { CategoryGroup, Item } from '../model/schema.ts'
import type { StylistContext } from './context.ts'
import { buildAffinity, isAccent, profileLookup } from './context.ts'
import { shoePairing } from './shoes.ts'

const COMPLEMENTS: Partial<Record<CategoryGroup, CategoryGroup[]>> = {
  tops: ['bottoms', 'footwear', 'outerwear'],
  bottoms: ['tops', 'footwear', 'outerwear'],
  outerwear: ['tops', 'bottoms', 'footwear'],
  footwear: ['bottoms', 'tops'],
}

export type Pairing = { item: Item; score: number; reason: string }

/** Pieces from other slots that go with `itemId`, best first, spread across slots. */
export function pairsWellWith(ctx: StylistContext, itemId: string, limit = 6): Pairing[] {
  const item = ctx.items.find((entry) => entry.id === itemId)
  if (!item) return []
  const profileOf = profileLookup(ctx.categories)
  const self = profileOf(item)
  const complements = self.group ? COMPLEMENTS[self.group] : undefined
  if (!complements || self.specialist) return []
  const affinity = buildAffinity(ctx.outfits, ctx.wearLogs)
  const occasionNames = new Map(ctx.occasions.map((occasion) => [occasion.id, occasion.name]))

  const scored: (Pairing & { group: CategoryGroup })[] = []
  for (const other of ctx.items) {
    if (other.id === item.id || other.status === 'retired') continue
    const that = profileOf(other)
    if (!that.group || !complements.includes(that.group) || that.specialist) continue

    const linked = affinity(item.id, other.id)
    let score = linked * 2
    let reason: string | undefined
    if (linked > 0) {
      const together = ctx.outfits.find(
        (outfit) => outfit.itemIds.includes(item.id) && outfit.itemIds.includes(other.id),
      )
      reason = together
        ? `Together in “${together.name ?? 'Untitled outfit'}”`
        : 'Worn together before'
    }

    const accentHere = isAccent(self.family, self.group)
    const accentThere = isAccent(that.family, that.group)
    if (accentHere && accentThere) {
      if (self.family === that.family) score += 0.2
      else score -= 1
    } else {
      score += 0.5
      if (!reason && accentHere !== accentThere) reason = 'A neutral to balance the colour'
    }
    if (self.patterned && that.patterned) score -= 0.8

    const shoes = self.slot === 'shoes' ? self : that.slot === 'shoes' ? that : undefined
    const bottom = self.slot === 'bottom' ? self : that.slot === 'bottom' ? that : undefined
    const pairing = shoes && bottom ? shoePairing(shoes, bottom) : undefined
    if (pairing) {
      score += pairing.score
      if (!reason && pairing.score > 0.2) reason = pairing.text
    }
    const upper = self.slot === 'top' ? self : that.slot === 'top' ? that : undefined
    const layer = self.slot === 'layer' ? self : that.slot === 'layer' ? that : undefined
    const cloth =
      upper && bottom
        ? fabricPairing(upper, bottom)
        : layer && upper
          ? layerPairing(layer, upper)
          : layer && bottom
            ? fabricPairing(layer, bottom)
            : undefined
    if (cloth) {
      score += cloth.score
      if (!reason && cloth.score >= 0.25) reason = cloth.text
    }
    const formalityGap = Math.abs(self.formality - that.formality)
    if (formalityGap > 1.25) score -= 0.4 * (formalityGap - 1.25)
    else score += 0.2

    const shared = item.occasionIds.filter((id) => other.occasionIds.includes(id))
    if (shared.length > 0) {
      score += 0.5 + 0.2 * shared.length
      reason ??= `Both for ${shared
        .map((id) => occasionNames.get(id))
        .filter(Boolean)
        .slice(0, 2)
        .join(' and ')}`
    }
    const seasons = item.seasons.filter((season) => other.seasons.includes(season))
    if (item.seasons.length === 0 || other.seasons.length === 0) score += 0
    else if (seasons.length === 0) score -= 1.5
    else {
      score += 0.1 * seasons.length
      if (!reason && seasons.length <= 2) reason = `Both suit ${seasons.join(' and ')}`
    }
    if (other.status === 'wishlist') score -= 0.3

    scored.push({ item: other, group: that.group, score, reason: reason ?? 'Easy match' })
  }

  scored.sort((a, b) => b.score - a.score || a.item.name.localeCompare(b.item.name))
  const perGroup = Math.ceil(limit / 2)
  const counts = new Map<CategoryGroup, number>()
  const result: Pairing[] = []
  for (const entry of scored) {
    if (result.length >= limit) break
    const used = counts.get(entry.group) ?? 0
    if (used >= perGroup) continue
    counts.set(entry.group, used + 1)
    result.push({ item: entry.item, score: entry.score, reason: entry.reason })
  }
  return result
}
