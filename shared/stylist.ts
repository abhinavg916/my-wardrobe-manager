/**
 * The stylist: outfit suggestions, "goes well with" and wardrobe gaps.
 *
 * Everything here is a pure function of the closet data, so the same inputs (including `seed`)
 * always give the same answer. Each suggestion carries short, human-readable reasons so the user
 * can see why it was picked rather than trusting a black box.
 *
 * Colour rules: neutrals (black, grey, white, cream, beige, brown, navy, olive, and blue on
 * bottoms, i.e. denim) go with anything. An outfit reads best with at most one accent colour
 * and at most one loud pattern.
 */
import { daysBetween } from './dates.ts'
import type {
  Category,
  CategoryGroup,
  ColorFamily,
  Item,
  Occasion,
  Outfit,
  WearLog,
  Weather,
} from './schema.ts'
import type { WearIndex } from './stats.ts'
import { isOwned, wearStatsFor } from './stats.ts'

export type StylistContext = {
  items: readonly Item[]
  categories: readonly Category[]
  occasions: readonly Occasion[]
  outfits: readonly Outfit[]
  wearLogs: readonly WearLog[]
  index: WearIndex
  /** YYYY-MM-DD, the user's local date. */
  today: string
}

// ---------------------------------------------------------------------------------------------
// Small helpers

/** Deterministic PRNG (mulberry32): the same seed gives the same shuffle. */
function random(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const NEUTRALS: ReadonlySet<ColorFamily> = new Set([
  'black',
  'grey',
  'white',
  'cream',
  'beige',
  'brown',
  'navy',
  'olive',
])

const LOUD_PATTERNS = new Set(['striped', 'checked', 'printed', 'graphic'])

const OPPOSITE_WEATHER: Partial<Record<Weather, Weather>> = { hot: 'cold', cold: 'hot' }

function groupLookup(categories: readonly Category[]) {
  const byId = new Map(categories.map((category) => [category.id, category.group]))
  return (item: Item): CategoryGroup | undefined => byId.get(item.categoryId)
}

const mainColor = (item: Item) => item.colors[0]?.family

function isAccent(item: Item, group: CategoryGroup | undefined) {
  const family = mainColor(item)
  if (!family) return false
  if (family === 'blue' && group === 'bottoms') return false
  return !NEUTRALS.has(family)
}

const pairKey = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`)

/** How strongly two items are already linked: saved together (weighted by rating) and worn together. */
function buildAffinity(outfits: readonly Outfit[], wearLogs: readonly WearLog[]) {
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
function relatedOccasions(occasionId: string, occasions: readonly Occasion[]) {
  const related = new Set([occasionId])
  const occasion = occasions.find((entry) => entry.id === occasionId)
  if (occasion?.parentId) related.add(occasion.parentId)
  for (const entry of occasions) if (entry.parentId === occasionId) related.add(entry.id)
  return related
}

// ---------------------------------------------------------------------------------------------
// Outfit suggestions

export type SuggestOptions = {
  occasionId?: string
  weather?: Weather
  /** Plan with wishlist pieces too (they're never logged as worn). */
  includeWishlist?: boolean
  seed?: number
  count?: number
}

export type Suggestion = {
  /** Stable id for this combination (sorted item ids). */
  key: string
  /** In wearing order: outerwear, top, bottom, footwear. */
  itemIds: string[]
  score: number
  reasons: string[]
  /** A saved outfit with exactly these pieces, if there is one. */
  outfitId?: string
}

export type SuggestResult = {
  suggestions: Suggestion[]
  /** Required slots with no candidates (e.g. no tops you own that fit the occasion). */
  missing: CategoryGroup[]
}

const REQUIRED_SLOTS: CategoryGroup[] = ['tops', 'bottoms', 'footwear']
const SLOT_ORDER: CategoryGroup[] = ['outerwear', 'tops', 'bottoms', 'footwear']
const PER_SLOT = 8

type Candidate = { item: Item; group: CategoryGroup; score: number; notes: string[] }

export function suggestOutfits(ctx: StylistContext, options: SuggestOptions = {}): SuggestResult {
  const { occasionId, weather, includeWishlist = false, seed = 1, count = 3 } = options
  const rand = random(seed)
  const groupOf = groupLookup(ctx.categories)
  const affinity = buildAffinity(ctx.outfits, ctx.wearLogs)
  const wanted = occasionId ? relatedOccasions(occasionId, ctx.occasions) : undefined
  const occasionName = occasionId
    ? ctx.occasions.find((entry) => entry.id === occasionId)?.name
    : undefined

  const ratingByItem = new Map<string, number[]>()
  for (const outfit of ctx.outfits) {
    if (outfit.rating === undefined) continue
    for (const id of outfit.itemIds)
      ratingByItem.set(id, [...(ratingByItem.get(id) ?? []), outfit.rating])
  }

  const hasHistory = ctx.wearLogs.length > 0
  const candidates = new Map<CategoryGroup, Candidate[]>()
  for (const item of ctx.items) {
    // Laundry and stored pieces aren't available today.
    const available = item.status === 'active' || (includeWishlist && item.status === 'wishlist')
    if (!available) continue
    const group = groupOf(item)
    if (!group || !SLOT_ORDER.includes(group)) continue

    let score = 0
    const notes: string[] = []
    if (occasionId && wanted) {
      if (item.occasionIds.length === 0) score -= 0.5
      else if (item.occasionIds.includes(occasionId)) score += 2
      else if (item.occasionIds.some((id) => wanted.has(id))) score += 1.5
      else continue
    }
    if (weather) {
      const opposite = OPPOSITE_WEATHER[weather]
      if (item.weather.length === 0) score -= 0.25
      else if (item.weather.includes(weather)) score += 1
      // Only rule out pieces made just for the opposite weather (shorts on a cold day). Chinos
      // tagged hot/mild still work under a jacket, so other mismatches only cost a little.
      else if (opposite && item.weather.every((entry) => entry === opposite)) continue
      else score -= 0.5
    }
    if (item.status === 'wishlist') score -= 0.75
    else {
      const { lastWorn } = wearStatsFor(ctx.index, item.id)
      if (lastWorn) {
        const days = daysBetween(lastWorn, ctx.today)
        if (days <= 1) score -= 2
        else if (days <= 3) score -= 1
        else score += Math.min(days, 28) / 28
        if (days >= 14) notes.push(`${item.name} hasn't been worn in ${days} days`)
      } else if (hasHistory) {
        // Only meaningful once wears are being logged; before that everything is "never worn".
        score += 0.5
        notes.push(`Gives the ${item.name.toLowerCase()} its first wear`)
      }
    }
    const ratings = ratingByItem.get(item.id)
    if (ratings) score += (ratings.reduce((a, b) => a + b, 0) / ratings.length - 3) * 0.3
    score += rand() * 0.8
    candidates.set(group, [...(candidates.get(group) ?? []), { item, group, score, notes }])
  }

  const missing = REQUIRED_SLOTS.filter((group) => !candidates.get(group)?.length)
  if (missing.length > 0) return { suggestions: [], missing }

  const top = (group: CategoryGroup, n: number) =>
    [...(candidates.get(group) ?? [])].sort((a, b) => b.score - a.score).slice(0, n)

  // Outerwear: needed when it's cold or raining, optional otherwise, never when it's hot.
  const outer = top('outerwear', 6)
  const needsLayer = weather === 'cold' || weather === 'rainy'
  const layerChoices: (Candidate | undefined)[] =
    weather === 'hot'
      ? [undefined]
      : needsLayer && outer.length > 0
        ? outer
        : [undefined, ...outer.slice(0, 4)]

  const combos: { pieces: Candidate[]; score: number; harmony: string | undefined }[] = []
  for (const layer of layerChoices) {
    for (const shirt of top('tops', PER_SLOT)) {
      for (const bottom of top('bottoms', PER_SLOT)) {
        for (const shoes of top('footwear', PER_SLOT)) {
          const pieces = [layer, shirt, bottom, shoes].filter(
            (p): p is Candidate => p !== undefined,
          )
          let score = pieces.reduce((sum, piece) => sum + piece.score, 0)
          if (layer && !needsLayer) score -= 0.3
          for (let i = 0; i < pieces.length; i++) {
            for (let j = i + 1; j < pieces.length; j++) {
              const a = pieces[i]
              const b = pieces[j]
              if (a && b) score += affinity(a.item.id, b.item.id)
            }
          }
          const accents = pieces.filter((piece) => isAccent(piece.item, piece.group))
          const accentFamilies = new Set(accents.map((piece) => mainColor(piece.item)))
          let harmony: string | undefined
          if (accents.length === 0) {
            score += 0.6
            harmony = 'All neutrals, so everything goes together'
          } else if (accentFamilies.size === 1 && accents.length === 1) {
            score += 1
            harmony = `One accent colour (${mainColor(accents[0]!.item)}) on neutrals`
          } else if (accentFamilies.size === 1) {
            score += 0.3
            harmony = `Tonal ${[...accentFamilies][0]} look`
          } else score -= accentFamilies.size >= 3 ? 2 : 0.8
          const loud = pieces.filter(
            (piece) => piece.item.pattern && LOUD_PATTERNS.has(piece.item.pattern),
          )
          if (loud.length >= 2) score -= 1.2
          combos.push({ pieces, score, harmony })
        }
      }
    }
  }
  combos.sort((a, b) => b.score - a.score)

  // Pick the best combinations that differ from each other. First pass: share at most one piece
  // with any earlier pick, and use no piece in more than two looks. Later passes relax this for
  // small closets, down to "not the exact same look".
  const picked: typeof combos = []
  const overlap = (a: Candidate[], b: Candidate[]) =>
    a.filter((piece) => b.some((other) => other.item.id === piece.item.id)).length
  const timesUsed = (piece: Candidate) =>
    picked.filter((other) => other.pieces.some((p) => p.item.id === piece.item.id)).length
  for (const maxShared of [1, 2, 3]) {
    for (const combo of combos) {
      if (picked.length >= count) break
      if (picked.includes(combo)) continue
      if (maxShared === 1 && combo.pieces.some((piece) => timesUsed(piece) >= 2)) continue
      if (
        picked.every(
          (other) =>
            overlap(combo.pieces, other.pieces) <= Math.min(maxShared, combo.pieces.length - 1),
        )
      ) {
        picked.push(combo)
      }
    }
  }

  const suggestions = picked.map(({ pieces, score, harmony }) => {
    const ordered = [...pieces].sort(
      (a, b) => SLOT_ORDER.indexOf(a.group) - SLOT_ORDER.indexOf(b.group),
    )
    const reasons: string[] = []
    const ids = ordered.map((piece) => piece.item.id)
    const saved = ctx.outfits.find((outfit) => ids.every((id) => outfit.itemIds.includes(id)))
    const exact = saved && saved.itemIds.length === ids.length ? saved : undefined
    if (saved) {
      reasons.push(
        `${exact ? 'Same pieces as' : 'Part of'} your saved outfit “${saved.name ?? 'Untitled outfit'}”`,
      )
    } else {
      let best: { a: Item; b: Item; weight: number } | undefined
      for (let i = 0; i < ordered.length; i++) {
        for (let j = i + 1; j < ordered.length; j++) {
          const a = ordered[i]!.item
          const b = ordered[j]!.item
          const weight = affinity(a.id, b.id)
          if (weight > (best?.weight ?? 0)) best = { a, b, weight }
        }
      }
      if (best)
        reasons.push(
          `You've put the ${best.a.name.toLowerCase()} with the ${best.b.name.toLowerCase()} before`,
        )
    }
    if (occasionName) {
      const tagged = ordered.filter((piece) => piece.item.occasionIds.some((id) => wanted?.has(id)))
      reasons.push(
        tagged.length === ordered.length
          ? `Every piece is tagged for ${occasionName}`
          : `${tagged.length} of ${ordered.length} pieces are tagged for ${occasionName}`,
      )
    }
    const layer = ordered.find((piece) => piece.group === 'outerwear')
    if (weather && layer && needsLayer)
      reasons.push(
        `The ${layer.item.name.toLowerCase()} covers the ${weather === 'cold' ? 'cold' : 'rain'}`,
      )
    else if (weather && ordered.every((piece) => piece.item.weather.includes(weather))) {
      reasons.push(`Every piece is made for ${weather} weather`)
    }
    if (harmony) reasons.push(harmony)
    const note = ordered.flatMap((piece) => piece.notes)[0]
    if (note) reasons.push(note)
    const wishlist = ordered.filter((piece) => piece.item.status === 'wishlist').length
    if (wishlist > 0)
      reasons.push(
        `${wishlist} ${wishlist === 1 ? 'piece is' : 'pieces are'} still on your wishlist`,
      )
    return { key: [...ids].sort().join(','), itemIds: ids, score, reasons, outfitId: exact?.id }
  })

  return { suggestions, missing: [] }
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
  const groupOf = groupLookup(ctx.categories)
  const group = groupOf(item)
  const complements = group ? COMPLEMENTS[group] : undefined
  if (!complements) return []
  const affinity = buildAffinity(ctx.outfits, ctx.wearLogs)
  const occasionNames = new Map(ctx.occasions.map((occasion) => [occasion.id, occasion.name]))

  const scored: (Pairing & { group: CategoryGroup })[] = []
  for (const other of ctx.items) {
    if (other.id === item.id || other.status === 'retired') continue
    const otherGroup = groupOf(other)
    if (!otherGroup || !complements.includes(otherGroup)) continue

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

    const accentHere = isAccent(item, group)
    const accentThere = isAccent(other, otherGroup)
    if (accentHere && accentThere) {
      if (mainColor(item) === mainColor(other)) score += 0.2
      else score -= 1
    } else {
      score += 0.5
      if (!reason && accentHere !== accentThere) reason = 'A neutral to balance the colour'
    }

    const shared = item.occasionIds.filter((id) => other.occasionIds.includes(id))
    if (shared.length > 0) {
      score += 0.5 + 0.2 * shared.length
      reason ??= `Both for ${shared
        .map((id) => occasionNames.get(id))
        .filter(Boolean)
        .slice(0, 2)
        .join(' and ')}`
    }
    const weatherOverlap =
      item.weather.length === 0 ||
      other.weather.length === 0 ||
      item.weather.some((entry) => other.weather.includes(entry))
    if (weatherOverlap) score += 0.3
    else score -= 1
    if (other.status === 'wishlist') score -= 0.3

    scored.push({ item: other, group: otherGroup, score, reason: reason ?? 'Easy match' })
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

export type GapKind = 'unlock' | 'core' | 'weather' | 'occasion'

export type Gap = {
  id: string
  kind: GapKind
  title: string
  detail: string
  /** Wishlist pieces that would fill the gap. */
  itemIds: string[]
}

const CORE_GROUPS: CategoryGroup[] = ['tops', 'bottoms', 'footwear', 'outerwear']

const GROUP_NOUNS: Record<CategoryGroup, string> = {
  tops: 'tops',
  bottoms: 'bottoms',
  outerwear: 'outerwear',
  footwear: 'shoes',
  innerwear: 'innerwear',
  accessories: 'accessories',
}

const listNouns = (groups: readonly CategoryGroup[]) => {
  const nouns = groups.map((group) => GROUP_NOUNS[group])
  return nouns.length <= 1
    ? (nouns[0] ?? '')
    : `${nouns.slice(0, -1).join(', ')} and ${nouns.at(-1)}`
}

export function findGaps(ctx: StylistContext): Gap[] {
  const groupOf = groupLookup(ctx.categories)
  const owned = ctx.items.filter(isOwned)
  const wishlist = ctx.items.filter((item) => item.status === 'wishlist')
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

  // 3. Weather: something warm for cold days and something for the rain.
  const weatherNeeds: { weather: Weather; groups: CategoryGroup[]; title: string }[] = [
    { weather: 'cold', groups: ['outerwear'], title: 'Nothing warm for cold days' },
    { weather: 'rainy', groups: ['outerwear', 'footwear'], title: 'Nothing tagged for the rain' },
  ]
  for (const need of weatherNeeds) {
    const fits = (item: Item) => {
      const group = groupOf(item)
      return (
        group !== undefined && need.groups.includes(group) && item.weather.includes(need.weather)
      )
    }
    if (owned.some(fits)) continue
    const fillers = wishlist.filter(fits)
    gaps.push({
      id: `weather:${need.weather}`,
      kind: 'weather',
      title: need.title,
      detail:
        fillers.length > 0
          ? `Your wishlist has ${fillers.length} ${fillers.length === 1 ? 'piece' : 'pieces'} for it.`
          : `Tag ${listNouns(need.groups)} with “${need.weather}” weather, or add some.`,
      itemIds: fillers.map((item) => item.id),
    })
  }

  // 4. Occasions you dress for that are missing a slot. Slots you own nothing for at all are
  // already covered by the core gaps above, so they're left out here.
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
