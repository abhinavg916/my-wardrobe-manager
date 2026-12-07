/**
 * The stylist's shared context and helpers: the closet data it works from, a seeded random
 * generator, the colour rules, cached garment profiles and how strongly pieces are already linked.
 *
 * Everything in stylist/ is a pure function of the closet data, so the same inputs (including
 * `seed`) always give the same answer, and every result carries short reasons so the owner can
 * see why it was picked rather than trusting a black box.
 *
 * Colour rules: neutrals (black, grey, white, cream, beige, brown, navy, olive, and blue on
 * bottoms, i.e. denim) go with anything. An outfit reads best with at most one accent colour
 * and at most one pattern.
 */
import type {
  Brand,
  Category,
  CategoryGroup,
  ColorFamily,
  Item,
  Occasion,
  Outfit,
  WearLog,
} from '../model/schema.ts'
import type { WearIndex } from '../stats/wear-stats.ts'
import type { GarmentProfile } from './garment.ts'
import { garmentProfile } from './garment.ts'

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

/**
 * Garment profiles by item object, shared by every lookup: the generator, the trip scores and
 * their better-look search each build their own lookup, and re-reading every piece's words for
 * each was a large share of a trip page's time. Items are never mutated (an edit makes a new
 * object), so the object identifies its version; the category is checked because a renamed or
 * regrouped category changes the profile without touching the item.
 */
const profiles = new WeakMap<Item, { category: Category | undefined; profile: GarmentProfile }>()

export function profileLookup(categories: readonly Category[]) {
  const byId = new Map(categories.map((category) => [category.id, category]))
  return (item: Item): GarmentProfile => {
    const category = byId.get(item.categoryId)
    const cached = profiles.get(item)
    if (cached && cached.category === category) return cached.profile
    const profile = garmentProfile(item, category)
    profiles.set(item, { category, profile })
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

export const capitalise = (value: string) => value.charAt(0).toUpperCase() + value.slice(1)
