/**
 * Wardrobe balance: how the pieces spread across colours, types, brands, seasons, fabrics, fits,
 * patterns, dress levels and occasions. Counts only, no prices: it answers "is the wardrobe
 * balanced?", not "what did it cost?". The caller picks the scope (owned pieces, or owned plus
 * the wishlist to see the balance after planned buys).
 */
import type { Textile } from '../fabrics/taxonomy.ts'
import type {
  Category,
  CategoryGroup,
  ColorFamily,
  Fit,
  Item,
  Occasion,
  Pattern,
  Season,
} from '../model/schema.ts'
import { SEASONS } from '../model/schema.ts'
import { NEUTRALS, profileLookup } from '../stylist/context.ts'

export type Counted<K> = { key: K; count: number }

export const DRESS_LEVELS = ['active', 'casual', 'smart', 'dressy'] as const
export type DressLevel = (typeof DRESS_LEVELS)[number]

export type SeasonCoverage = {
  season: Season
  tops: number
  bottoms: number
  shoes: number
  layers: number
}

export type WardrobeBalance = {
  pieces: number
  groups: Counted<CategoryGroup>[]
  /** Main colours, most common first. */
  colours: Counted<ColorFamily>[]
  /** 0..1: clothes (not shoes or accessories) whose main colour is a neutral. */
  neutralShare: number
  categories: Counted<Category>[]
  brands: Counted<string | undefined>[]
  seasons: SeasonCoverage[]
  textiles: Counted<Textile>[]
  fits: Counted<Fit>[]
  patterns: Counted<Pattern>[]
  dressLevels: Counted<DressLevel>[]
  /** Top-level occasions; a child occasion counts towards its parent. */
  occasions: Counted<Occasion>[]
}

function tally<K>(keys: readonly K[]): Counted<K>[] {
  const counts = new Map<K, number>()
  for (const key of keys) counts.set(key, (counts.get(key) ?? 0) + 1)
  return [...counts].map(([key, count]) => ({ key, count })).sort((a, b) => b.count - a.count)
}

function dressLevel(formality: number): DressLevel {
  if (formality < 1.75) return 'active'
  if (formality < 2.75) return 'casual'
  if (formality < 3.75) return 'smart'
  return 'dressy'
}

const WEARABLE = new Set(['top', 'layer', 'bottom'])

export function wardrobeBalance(
  items: readonly Item[],
  categories: readonly Category[],
  occasions: readonly Occasion[],
): WardrobeBalance {
  const profileOf = profileLookup(categories)
  const pieces = items.map(profileOf)
  const byId = new Map(categories.map((category) => [category.id, category]))
  const clothes = pieces.filter((p) => WEARABLE.has(p.slot))

  const parentOf = new Map(occasions.map((occasion) => [occasion.id, occasion.parentId]))
  const occasionsById = new Map(occasions.map((occasion) => [occasion.id, occasion]))
  const topLevel = (id: string) => occasionsById.get(parentOf.get(id) ?? id)

  const categoryCounts = tally(items.map((item) => item.categoryId))
  return {
    pieces: items.length,
    groups: tally(pieces.flatMap((p) => (p.group ? [p.group] : []))),
    colours: tally(pieces.flatMap((p) => (p.family ? [p.family] : []))),
    neutralShare:
      clothes.length === 0
        ? 0
        : clothes.filter((p) => p.family !== undefined && NEUTRALS.has(p.family)).length /
          clothes.length,
    categories: categoryCounts.flatMap(({ key, count }) => {
      const category = byId.get(key)
      return category ? [{ key: category, count }] : []
    }),
    brands: tally(items.map((item) => item.brandId)),
    seasons: SEASONS.map((season) => {
      const fits = pieces.filter(
        (p) => p.item.seasons.length === 0 || p.item.seasons.includes(season),
      )
      const count = (slot: string) => fits.filter((p) => p.slot === slot).length
      return {
        season,
        tops: count('top'),
        bottoms: count('bottom'),
        shoes: count('shoes'),
        layers: count('layer'),
      }
    }),
    textiles: tally(clothes.flatMap((p) => (p.fabric ? [p.fabric.textile] : []))),
    fits: tally(clothes.flatMap((p) => (p.item.fit ? [p.item.fit] : []))),
    patterns: tally(clothes.map((p) => p.item.pattern ?? 'solid')),
    dressLevels: DRESS_LEVELS.map((level) => ({
      key: level,
      count: pieces.filter((p) => p.slot !== 'accessory' && dressLevel(p.formality) === level)
        .length,
    })),
    occasions: tally(
      items.flatMap((item) => [
        ...new Set(item.occasionIds.flatMap((id) => topLevel(id)?.id ?? [])),
      ]),
    ).flatMap(({ key, count }) => {
      const occasion = occasionsById.get(key)
      return occasion ? [{ key: occasion, count }] : []
    }),
  }
}
