/**
 * The stylist's shared pieces: context, helpers, "goes well with" and wardrobe gaps. The weekly
 * planner lives in week-plan.ts.
 *
 * Everything here is a pure function of the closet data, so the same inputs (including `seed`)
 * always give the same answer, and every result carries short reasons so the owner can see why
 * it was picked rather than trusting a black box.
 *
 * Colour rules: neutrals (black, grey, white, cream, beige, brown, navy, olive, and blue on
 * bottoms, i.e. denim) go with anything. An outfit reads best with at most one accent colour
 * and at most one pattern.
 */
import { fabricPairing, layerPairing } from './fabrics.ts'
import type { GarmentProfile } from './garment.ts'
import { garmentProfile } from './garment.ts'
import type {
  Brand,
  Category,
  CategoryGroup,
  ColorFamily,
  Item,
  Occasion,
  Outfit,
  WearLog,
} from './schema.ts'
import { SEASONS } from './schema.ts'
import type { WearIndex } from './stats.ts'
import { isOwned } from './stats.ts'

export type StylistContext = {
  items: readonly Item[]
  categories: readonly Category[]
  occasions: readonly Occasion[]
  brands: readonly Brand[]
  outfits: readonly Outfit[]
  wearLogs: readonly WearLog[]
  index: WearIndex
  /** YYYY-MM-DD, the user's local date. */
  today: string
}

// ---------------------------------------------------------------------------------------------
// Shared helpers

/** Deterministic PRNG (mulberry32): the same seed gives the same sequence. */
export function random(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const NEUTRALS: ReadonlySet<ColorFamily> = new Set([
  'black',
  'grey',
  'white',
  'cream',
  'beige',
  'brown',
  'navy',
  'olive',
])

/** A non-neutral main colour. Blue bottoms count as neutral: that's denim. */
export function isAccent(family: ColorFamily | undefined, group: CategoryGroup | undefined) {
  if (!family) return false
  if (family === 'blue' && group === 'bottoms') return false
  return !NEUTRALS.has(family)
}

export function profileLookup(categories: readonly Category[]) {
  const byId = new Map(categories.map((category) => [category.id, category]))
  const cache = new Map<string, GarmentProfile>()
  return (item: Item): GarmentProfile => {
    let profile = cache.get(item.id)
    if (!profile || profile.item !== item) {
      profile = garmentProfile(item, byId.get(item.categoryId))
      cache.set(item.id, profile)
    }
    return profile
  }
}

const pairKey = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`)

/** How strongly two items are already linked: saved together (weighted by rating) and worn together. */
export function buildAffinity(outfits: readonly Outfit[], wearLogs: readonly WearLog[]) {
  const affinity = new Map<string, number>()
  const add = (ids: readonly string[], weight: number) => {
    for (let i = 0; i < ids.length; i++) {
      for (let j = i + 1; j < ids.length; j++) {
        const a = ids[i]
        const b = ids[j]
        if (a === undefined || b === undefined) continue
        const key = pairKey(a, b)
        affinity.set(key, (affinity.get(key) ?? 0) + weight)
      }
    }
  }
  for (const outfit of outfits) add(outfit.itemIds, (outfit.rating ?? 3) / 3)
  const seen = new Set<string>()
  for (const log of wearLogs) {
    // One credit per day, so logging the same look twice in a day doesn't count double.
    const key = `${log.date}:${[...log.itemIds].sort().join(',')}`
    if (seen.has(key)) continue
    seen.add(key)
    add(log.itemIds, 0.3)
  }
  return (a: string, b: string) => Math.min(affinity.get(pairKey(a, b)) ?? 0, 3)
}

/** The occasion itself, its children, and its parent: all count as a fit. */
export function relatedOccasions(occasionId: string, occasions: readonly Occasion[]) {
  const related = new Set([occasionId])
  const occasion = occasions.find((entry) => entry.id === occasionId)
  if (occasion?.parentId) related.add(occasion.parentId)
  for (const entry of occasions) if (entry.parentId === occasionId) related.add(entry.id)
  return related
}

/** Shoes against bottoms: a stylist's pairing rules. Positive is a good match. */
export function shoePairing(
  shoes: GarmentProfile,
  bottom: GarmentProfile,
): { score: number; text: string } | undefined {
  const kind = bottom.bottom
  const jeans = kind === 'jeans'
  const tailored = kind === 'tailored' || kind === 'chinos'
  const easy = kind === 'linen' || kind === 'drawstring' || kind === 'shorts'
  const distressed = /ripped|acid/i.test(`${bottom.item.name} ${bottom.item.productName ?? ''}`)
  switch (shoes.shoe) {
    case 'formal':
      if (tailored) return { score: 0.4, text: 'Formal shoes finish tailored trousers properly' }
      if (jeans && bottom.value <= 0.3 && !distressed)
        return { score: 0.1, text: 'Formal shoes just about dress up dark denim' }
      return { score: -0.6, text: `Formal shoes are too dressy for ${bottom.noun}` }
    case 'loafer':
      if (easy || bottom.legLength === 'ankle')
        return { score: 0.5, text: `Loafers with ${bottom.noun}: the resort classic` }
      if (tailored) return { score: 0.4, text: `Loafers sharpen ${bottom.noun} without a tie` }
      if (distressed) return { score: -0.3, text: 'Loafers fight distressed denim' }
      return { score: 0.15, text: 'Loafers dress the denim up a notch' }
    case 'chelsea':
      if (jeans)
        return {
          score: 0.45,
          text: 'Chelsea boots slide under straight jeans for a long, clean line',
        }
      if (tailored) return { score: 0.3, text: `Chelsea boots keep ${bottom.noun} sleek` }
      return { score: -0.6, text: `Boots are too heavy for ${bottom.noun}` }
    case 'boot':
      if (jeans) return { score: 0.3, text: 'Boots and denim: a natural pair' }
      if (kind === 'shorts' || kind === 'linen' || kind === 'drawstring')
        return { score: -0.7, text: `Boots are too heavy for ${bottom.noun}` }
      return { score: 0, text: 'Boots work with these trousers' }
    case 'chunky':
      if (tailored && kind === 'tailored')
        return { score: -0.5, text: 'Chunky soles fight tailored trousers' }
      if (bottom.leg === 'straight' || bottom.leg === 'relaxed' || kind === 'joggers')
        return { score: 0.3, text: 'Chunky soles balance the straight leg' }
      if (bottom.leg === 'slim')
        return { score: -0.3, text: 'Chunky soles look heavy under a slim leg' }
      return { score: 0.1, text: 'Chunky sneakers keep it street' }
    case 'court':
    case 'suede-sneaker':
    case 'sneaker':
      if (kind === 'tailored') {
        return shoes.shoe === 'sneaker'
          ? { score: -0.3, text: 'Sporty sneakers fight tailored trousers' }
          : { score: 0.1, text: 'Clean sneakers dress wool trousers down on purpose' }
      }
      return {
        score: shoes.shoe === 'suede-sneaker' ? 0.3 : 0.25,
        text:
          shoes.shoe === 'suede-sneaker'
            ? `Suede sneakers soften ${bottom.noun}`
            : `Clean sneakers keep ${bottom.noun} easy`,
      }
    case 'sandal':
      if (easy) return { score: 0.4, text: `Sandals with ${bottom.noun}: easy and cool` }
      return {
        score: kind === 'tailored' ? -0.8 : -0.3,
        text: `Sandals look off with ${bottom.noun}`,
      }
    default:
      return undefined
  }
}

// ---------------------------------------------------------------------------------------------
// Goes well with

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

// ---------------------------------------------------------------------------------------------
// Wardrobe gaps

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

export const capitalise = (value: string) => value.charAt(0).toUpperCase() + value.slice(1)
