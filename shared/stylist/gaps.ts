/**
 * Wardrobe gaps: wishlist pieces that would complete saved outfits, slots with nothing owned,
 * seasons without an owned top, bottoms or shoes, and occasions missing a slot.
 */
import type { CategoryGroup, Item, Outfit } from '../model/schema.ts'
import { SEASONS } from '../model/schema.ts'
import { isOwned } from '../stats/wear-stats.ts'
import type { StylistContext } from './context.ts'
import { capitalise, profileLookup, relatedOccasions } from './context.ts'

export type GapKind = 'week' | 'unlock' | 'core' | 'season' | 'occasion'

export type Gap = {
  id: string
  kind: GapKind
  title: string
  detail: string
  /** Wishlist pieces that would fill the gap. */
  itemIds: string[]
}

export const REQUIRED_SLOTS: CategoryGroup[] = ['tops', 'bottoms', 'footwear']
const CORE_GROUPS: CategoryGroup[] = ['tops', 'bottoms', 'footwear', 'outerwear']

export const GROUP_NOUNS: Record<CategoryGroup, string> = {
  tops: 'tops',
  bottoms: 'bottoms',
  outerwear: 'outerwear',
  footwear: 'shoes',
  innerwear: 'innerwear',
  accessories: 'accessories',
}

export const listNouns = (groups: readonly CategoryGroup[]) => {
  const nouns = groups.map((group) => GROUP_NOUNS[group])
  return nouns.length <= 1
    ? (nouns[0] ?? '')
    : `${nouns.slice(0, -1).join(', ')} and ${nouns.at(-1)}`
}

export function findGaps(ctx: StylistContext): Gap[] {
  const profileOf = profileLookup(ctx.categories)
  const groupOf = (item: Item) => profileOf(item).group
  // Sportswear, sleepwear and the like don't fill everyday slots.
  const styled = (item: Item) => !profileOf(item).specialist
  const owned = ctx.items.filter((item) => isOwned(item) && styled(item))
  const wishlist = ctx.items.filter((item) => item.status === 'wishlist' && styled(item))
  const gaps: Gap[] = []

  // 1. Wishlist pieces that are the last missing piece of saved outfits.
  const unlocks = new Map<string, Outfit[]>()
  for (const outfit of ctx.outfits) {
    const pieces = outfit.itemIds
      .map((id) => ctx.items.find((item) => item.id === id))
      .filter((item): item is Item => item !== undefined)
    const notOwned = pieces.filter((item) => !isOwned(item))
    const only = notOwned[0]
    if (notOwned.length === 1 && only && only.status === 'wishlist') {
      unlocks.set(only.id, [...(unlocks.get(only.id) ?? []), outfit])
    }
  }
  for (const [itemId, outfits] of [...unlocks]
    .sort((a, b) => b[1].length - a[1].length)
    .slice(0, 5)) {
    const item = ctx.items.find((entry) => entry.id === itemId)
    if (!item) continue
    gaps.push({
      id: `unlock:${itemId}`,
      kind: 'unlock',
      title: `Buy the ${item.name.toLowerCase()} to complete ${outfits.length === 1 ? 'an outfit' : `${outfits.length} outfits`}`,
      detail: outfits.map((outfit) => outfit.name ?? 'Untitled outfit').join(', '),
      itemIds: [itemId],
    })
  }

  // 2. Core slots you don't own anything for.
  for (const group of CORE_GROUPS) {
    if (owned.some((item) => groupOf(item) === group)) continue
    const fillers = wishlist.filter((item) => groupOf(item) === group)
    gaps.push({
      id: `core:${group}`,
      kind: 'core',
      title: `You don't own any ${GROUP_NOUNS[group]} yet`,
      detail:
        fillers.length > 0
          ? `${fillers.length} on your wishlist. Mark them as bought when they arrive.`
          : `Add the ${GROUP_NOUNS[group]} you own, or put some on your wishlist.`,
      itemIds: fillers.map((item) => item.id),
    })
  }

  // 3. Seasons: a top, bottoms and shoes you own for every season. Pieces with no seasons set
  // aren't counted either way. Slots you own nothing for at all are covered above.
  for (const season of SEASONS) {
    const suits = (item: Item, group: CategoryGroup) =>
      groupOf(item) === group && item.seasons.includes(season)
    const lacking = REQUIRED_SLOTS.filter(
      (group) =>
        owned.some((item) => groupOf(item) === group) && !owned.some((item) => suits(item, group)),
    )
    if (lacking.length === 0) continue
    const fillers = wishlist.filter((item) => lacking.some((group) => suits(item, group)))
    gaps.push({
      id: `season:${season}`,
      kind: 'season',
      title: `${capitalise(season)}: no ${listNouns(lacking)} you own`,
      detail:
        fillers.length > 0
          ? `${fillers.length} wishlist ${fillers.length === 1 ? 'piece suits' : 'pieces suit'} ${season}.`
          : `Set seasons on the pieces you own, or add some for ${season}.`,
      itemIds: fillers.map((item) => item.id),
    })
  }

  // 4. Occasions you dress for that are missing a slot.
  const ownedGroups = new Set(owned.map(groupOf))
  const usedOccasions = new Set([
    ...owned.flatMap((item) => item.occasionIds),
    ...ctx.outfits.flatMap((outfit) => outfit.occasionIds),
  ])
  for (const occasion of ctx.occasions) {
    if (occasion.parentId || !usedOccasions.has(occasion.id)) continue
    const related = relatedOccasions(occasion.id, ctx.occasions)
    const forOccasion = (item: Item) => item.occasionIds.some((id) => related.has(id))
    const ownedHere = owned.filter(forOccasion)
    if (ownedHere.length === 0) continue
    const lacking = REQUIRED_SLOTS.filter(
      (group) => ownedGroups.has(group) && !ownedHere.some((item) => groupOf(item) === group),
    )
    if (lacking.length === 0) continue
    const fillers = wishlist.filter((item) => {
      const group = groupOf(item)
      return forOccasion(item) && group !== undefined && lacking.includes(group)
    })
    gaps.push({
      id: `occasion:${occasion.id}`,
      kind: 'occasion',
      title: `${occasion.name}: no ${listNouns(lacking)} you own`,
      detail:
        fillers.length > 0
          ? `${fillers.length} wishlist ${fillers.length === 1 ? 'piece fits' : 'pieces fit'}.`
          : `Tag pieces you own for ${occasion.name}, or add some.`,
      itemIds: fillers.map((item) => item.id),
    })
  }

  return gaps
}
