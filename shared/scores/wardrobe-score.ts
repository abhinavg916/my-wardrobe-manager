/**
 * The wardrobe score: how well the wardrobe works as a whole, out of 10, on nineteen fixed
 * parameters. The caller picks the scope (owned pieces, or owned plus the wishlist to see the
 * wardrobe after the planned buys). Prices never count.
 *
 * The heavy parameters are the ones that decide whether the owner can get dressed well every
 * day: the essentials are there, the pieces combine, the mix of tops, bottoms and shoes is
 * balanced, colours and seasons and occasions are covered, and the pieces flatter the build.
 * The light ones refine it: quality, duplicates, basics against statements, how many brands,
 * shoes for each dress level, care, comfort, the Indian climate and a coherent style. Wear
 * habits (rotation, evenness, repeating outfits) count once wears are logged.
 */
import { addDays } from '../calendar/dates.ts'
import { bodyEffect, fabricPairing } from '../fabrics/fabric-map.ts'
import type { Brand, Category, Item, Occasion, WearLog } from '../model/schema.ts'
import { SEASONS } from '../model/schema.ts'
import { NEUTRALS, isAccent, profileLookup, relatedOccasions } from '../stylist/context.ts'
import type { GarmentProfile } from '../stylist/garment.ts'
import { essentialsCoverage } from '../wardrobe/gaps.ts'
import { breathability, careOf, pieceQuality } from './pieces.ts'
import type { PieceFocus, Score, ScorePart } from './score.ts'
import { average, clamp01, combine } from './score.ts'

export type WardrobeScoreInput = {
  /** The pieces in scope: owned, or owned plus the wishlist. */
  items: readonly Item[]
  categories: readonly Category[]
  occasions: readonly Occasion[]
  brands: readonly Brand[]
  wearLogs: readonly WearLog[]
  /** YYYY-MM-DD. */
  today: string
}

type SlotRule = (p: GarmentProfile) => boolean
type OccasionRule = {
  name: string
  /** Managed occasions whose tag also counts. */
  tags: readonly string[]
  top: SlotRule
  bottom: SlotRule
  shoes: SlotRule
}

const collared = (p: GarmentProfile) =>
  p.neckline === 'collar' ||
  p.neckline === 'camp-collar' ||
  p.neckline === 'open-collar' ||
  p.neckline === 'band'
const longLeg = (p: GarmentProfile) => p.bottom !== 'shorts' && p.bottom !== 'joggers'
const plainShoe = (p: GarmentProfile) => p.specialist !== 'sport' && p.shoe !== 'sandal'

/**
 * The occasions most months call for, judged on the pieces themselves (dress level, cut, shoe
 * type) because occasion tags are sparse; a piece tagged with the occasion counts too.
 */
const CORE_OCCASIONS: readonly OccasionRule[] = [
  {
    name: 'Casual',
    tags: ['casual', 'everyday', 'weekend'],
    top: (p) => p.formality <= 3 && !p.specialist,
    bottom: (p) => p.formality <= 3 && !p.specialist,
    shoes: (p) => p.shoe === 'sneaker' || p.shoe === 'court' || p.shoe === 'chunky',
  },
  {
    name: 'Smart casual',
    tags: ['smart casual'],
    top: (p) => collared(p) || p.formality >= 2.75,
    bottom: (p) => longLeg(p) && p.formality >= 2.5,
    shoes: (p) =>
      p.shoe === 'loafer' ||
      p.shoe === 'suede-sneaker' ||
      p.shoe === 'chelsea' ||
      p.shoe === 'formal',
  },
  {
    name: 'Office',
    tags: ['office', 'formal'],
    top: (p) => collared(p) && p.formality >= 3,
    bottom: (p) => (p.bottom === 'chinos' || p.bottom === 'tailored') && p.formality >= 3,
    shoes: (p) => p.shoe === 'loafer' || p.shoe === 'formal' || p.shoe === 'chelsea',
  },
  {
    name: 'Date night',
    tags: ['date', 'evening out'],
    top: (p) => !p.specialist && (p.formality >= 2.75 || p.evening >= 0.5),
    bottom: (p) => longLeg(p) && p.formality >= 2.5,
    shoes: (p) => plainShoe(p) && p.formality >= 2.5,
  },
  {
    name: 'Party',
    tags: ['party', 'events'],
    top: (p) => !p.specialist && (p.evening >= 0.4 || (p.value <= 0.3 && p.formality >= 2.5)),
    bottom: (p) => longLeg(p) && !p.specialist,
    shoes: plainShoe,
  },
  {
    name: 'Beach',
    tags: ['beach'],
    top: (p) => !p.specialist && (breathability(p) >= 0.7 || p.resort >= 0.5),
    bottom: (p) => p.bottom === 'shorts' || p.specialist === 'swim',
    shoes: (p) => p.shoe === 'sandal',
  },
  {
    name: 'Gym',
    tags: ['fitness', 'gym'],
    top: (p) => p.specialist === 'sport',
    bottom: (p) => p.specialist === 'sport',
    shoes: (p) => p.specialist === 'sport',
  },
]
/** Pieces in the shapes the owner buys (catalog-curation.md). */
const HOUSE_FITS = new Set(['regular', 'straight', 'boxy', 'relaxed'])
const RECENT_DAYS = 90
/** Wear habits only count once there's enough history to say something. */
export const MIN_DAYS_LOGGED = 14

const recentWears = (wearLogs: readonly WearLog[], today: string) => {
  const since = addDays(today, -RECENT_DAYS)
  return wearLogs.filter((log) => log.date >= since && log.date <= today)
}

/** Days with a wear logged in the window the wear habits are judged on. */
export const daysLogged = (wearLogs: readonly WearLog[], today: string) =>
  new Set(recentWears(wearLogs, today).map((log) => log.date)).size

const percent = (share: number) => `${Math.round(share * 100)}%`
const share = <T>(list: readonly T[], test: (value: T) => boolean) =>
  list.length === 0 ? undefined : list.filter(test).length / list.length

/** 1 at the ideal ratio, 0 at three times (or a third of) it. */
const nearRatio = (count: number, per: number, ideal: number) =>
  per === 0 ? 0 : clamp01(1 - Math.abs(Math.log(count / per / ideal)) / Math.log(3))

/**
 * 0..1: how well a top and bottoms go together: 0 when two accents compete, the cloths clash
 * or the dress levels are far apart; 1 for a classic or good cloth pairing, 0.6 for a fine one.
 */
function combines(top: GarmentProfile, bottom: GarmentProfile) {
  if (isAccent(top.family, top.group) && isAccent(bottom.family, bottom.group)) return 0
  if (Math.abs(top.formality - bottom.formality) > 1.25) return 0
  const tier = fabricPairing(top, bottom)?.tier
  if (tier === 'clash' || tier === 'avoid') return 0
  return tier === 'classic' || tier === 'good' ? 1 : 0.6
}

/** 0..1: how a piece works on the owner's build (the fabric map's body effects and the cut). */
function flattering(p: GarmentProfile) {
  if (p.slot === 'bottom') {
    const leg = p.leg === 'straight' || p.leg === 'regular' ? 0.1 : p.leg === 'slim' ? -0.1 : 0
    return clamp01(0.5 + (bodyEffect(p.fabric, 'lower')?.score ?? 0) + leg)
  }
  return clamp01(
    0.5 + (bodyEffect(p.fabric, 'upper')?.score ?? 0) + 0.1 * p.shoulder - 0.1 * p.cling,
  )
}

export function wardrobeScore(input: WardrobeScoreInput): Score {
  const { items, categories, occasions, brands, wearLogs, today } = input
  const profileOf = profileLookup(categories)
  const pieces = items.filter((item) => item.status !== 'retired').map(profileOf)
  const everyday = pieces.filter(
    (p) => p.specialist !== 'innerwear' && p.specialist !== 'sleep' && p.specialist !== 'swim',
  )
  const tops = everyday.filter((p) => p.slot === 'top')
  const bottoms = everyday.filter((p) => p.slot === 'bottom')
  const shoes = everyday.filter((p) => p.slot === 'shoes')
  const clothes = everyday.filter(
    (p) => p.slot === 'top' || p.slot === 'layer' || p.slot === 'bottom',
  )
  const worn = [...clothes, ...shoes]

  const essentials = essentialsCoverage(items, categories)

  const styled = (p: GarmentProfile) => p.specialist === undefined
  const partners = tops.filter(styled).map((top) => {
    const options = bottoms.filter(styled)
    return options.length === 0
      ? 0
      : options.reduce((sum, bottom) => sum + combines(top, bottom), 0) / options.length
  })

  const neutralShare = share(clothes, (p) => p.family !== undefined && NEUTRALS.has(p.family))
  const accents = new Set(
    clothes.flatMap((p) => (p.family && !NEUTRALS.has(p.family) ? [p.family] : [])),
  ).size

  const seasonCover = SEASONS.map((season) => {
    const fits = everyday.filter(
      (p) => p.item.seasons.length === 0 || p.item.seasons.includes(season),
    )
    const count = (slot: string) => fits.filter((p) => p.slot === slot).length
    return {
      season,
      value:
        (Math.min(1, count('top') / 4) +
          Math.min(1, count('bottom') / 2) +
          Math.min(1, count('shoes') / 2)) /
        3,
    }
  })
  const thinnest = [...seasonCover].sort((a, b) => a.value - b.value)[0]

  const undressed = CORE_OCCASIONS.filter((rule) => {
    const tagIds = new Set(
      occasions
        .filter((occasion) => rule.tags.includes(occasion.name.toLowerCase()))
        .flatMap((occasion) => [...relatedOccasions(occasion.id, occasions)]),
    )
    const fits = (slot: 'top' | 'bottom' | 'shoes') =>
      pieces.some(
        (p) =>
          p.slot === slot &&
          p.specialist !== 'innerwear' &&
          p.specialist !== 'sleep' &&
          (rule[slot](p) || p.item.occasionIds.some((id) => tagIds.has(id))),
      )
    return !(fits('top') && fits('bottom') && fits('shoes'))
  })

  const flatter = clothes.map(flattering)

  // A second piece of the same type, colour and pattern is a spare for laundry days; more than
  // two start to repeat each other.
  const groups = new Map<string, { count: number; sample: GarmentProfile }>()
  for (const p of clothes) {
    const key = [p.item.categoryId, p.family, p.item.pattern ?? 'solid', p.item.fit].join('|')
    const group = groups.get(key)
    groups.set(key, { count: (group?.count ?? 0) + 1, sample: group?.sample ?? p })
  }
  const duplicates = [...groups.values()].reduce(
    (sum, group) => sum + Math.max(0, group.count - 2),
    0,
  )
  const biggest = [...groups.values()].sort((a, b) => b.count - a.count)[0]
  const categoryNames = new Map(categories.map((category) => [category.id, category.name]))
  const describeGroup = (p: GarmentProfile) => {
    const category = categoryNames.get(p.item.categoryId) ?? 'pieces'
    const pattern = p.item.pattern && p.item.pattern !== 'solid' ? p.item.pattern : undefined
    return [p.family, pattern, category.replace(/^[A-Z](?!-)/, (letter) => letter.toLowerCase())]
      .filter(Boolean)
      .join(' ')
  }

  const groupFocus = ({ item, family }: GarmentProfile): PieceFocus => ({
    category: [item.categoryId],
    color: family ? [family] : undefined,
    pattern: item.pattern ? [item.pattern] : undefined,
    fit: item.fit ? [item.fit] : undefined,
  })

  const basics = share(
    clothes,
    (p) => !p.patterned && p.family !== undefined && NEUTRALS.has(p.family),
  )

  const brandCounts = new Map<string, number>()
  for (const item of items) {
    if (item.brandId) brandCounts.set(item.brandId, (brandCounts.get(item.brandId) ?? 0) + 1)
  }
  const branded = [...brandCounts.values()].reduce((sum, count) => sum + count, 0)
  const [leadId, leadCount = 0] = [...brandCounts].sort((a, b) => b[1] - a[1])[0] ?? []
  const lead = brands.find((brand) => brand.id === leadId)
  const leadShare = branded === 0 ? 0 : leadCount / branded

  const shoeKinds = {
    sneakers: shoes.some((p) => p.shoe === 'sneaker' || p.shoe === 'court'),
    'smart shoes': shoes.some(
      (p) => p.shoe === 'loafer' || p.shoe === 'formal' || p.shoe === 'chelsea',
    ),
    sandals: shoes.some((p) => p.shoe === 'sandal'),
    'sports shoes': shoes.some((p) => p.specialist === 'sport'),
  }
  const missingShoes = Object.entries(shoeKinds).flatMap(([kind, has]) => (has ? [] : [kind]))

  const recentLogs = recentWears(wearLogs, today)
  const ownedIds = new Set(
    items
      .filter((item) => item.status !== 'wishlist' && item.status !== 'retired')
      .map((i) => i.id),
  )
  const wears = new Map<string, number>()
  for (const log of recentLogs) {
    for (const id of new Set(log.itemIds)) wears.set(id, (wears.get(id) ?? 0) + 1)
  }
  const ownedWorn = worn.filter((p) => ownedIds.has(p.item.id))
  const rotation = share(ownedWorn, (p) => wears.has(p.item.id))
  const wearCounts = ownedWorn.map((p) => wears.get(p.item.id) ?? 0).sort((a, b) => b - a)
  const totalWears = wearCounts.reduce((sum, count) => sum + count, 0)
  const topFifth = wearCounts
    .slice(0, Math.max(1, Math.ceil(wearCounts.length / 5)))
    .reduce((sum, count) => sum + count, 0)
  const combos = new Set(recentLogs.map((log) => [...new Set(log.itemIds)].sort().join('|'))).size
  const logged = daysLogged(wearLogs, today) >= MIN_DAYS_LOGGED

  const careLoad = average(clothes.map(careOf))
  const textileCounts = new Map<string, number>()
  for (const p of clothes) {
    if (p.fabric)
      textileCounts.set(p.fabric.textile, (textileCounts.get(p.fabric.textile) ?? 0) + 1)
  }
  const mainTextiles = [...textileCounts.values()]
    .sort((a, b) => b - a)
    .slice(0, 6)
    .reduce((sum, count) => sum + count, 0)
  const withFabric = [...textileCounts.values()].reduce((sum, count) => sum + count, 0)
  const fitted = clothes.filter((p) => p.item.fit)
  const houseFits = share(fitted, (p) => p.item.fit !== undefined && HOUSE_FITS.has(p.item.fit))
  const breathable = share(clothes, (p) => breathability(p) >= 0.6)

  const parts: ScorePart[] = [
    {
      key: 'essentials',
      label: 'Essentials',
      weight: 12,
      value: essentials.value,
      note: `${essentials.covered} of ${essentials.total} essentials covered`,
    },
    {
      key: 'versatility',
      label: 'Versatility',
      weight: 12,
      value: average(partners.map((partShare) => clamp01(partShare / 0.6))),
      note: `A top goes well with ${percent(average(partners) ?? 0)} of the bottoms`,
    },
    {
      key: 'balance',
      label: 'Balance',
      weight: 8,
      value:
        tops.length + bottoms.length + shoes.length === 0
          ? undefined
          : (nearRatio(tops.length, bottoms.length, 2.5) +
              nearRatio(bottoms.length, shoes.length, 1.5)) /
            2,
      note: `${tops.length} tops, ${bottoms.length} bottoms, ${shoes.length} pairs of shoes`,
    },
    {
      key: 'colour',
      label: 'Colour cohesion',
      weight: 8,
      value:
        neutralShare === undefined
          ? undefined
          : (clamp01(neutralShare / 0.65) + (accents <= 4 ? 1 : clamp01(1 - (accents - 4) / 4))) /
            2,
      note:
        neutralShare === undefined
          ? undefined
          : `${percent(neutralShare)} neutrals, ${accents} accent colours`,
    },
    {
      key: 'seasons',
      label: 'Season coverage',
      weight: 8,
      value: average(seasonCover.map((entry) => entry.value)),
      note:
        thinnest && thinnest.value < 1
          ? `Thinnest in ${thinnest.season}`
          : 'Every season has tops, bottoms and shoes',
    },
    {
      key: 'occasions',
      label: 'Occasion coverage',
      weight: 8,
      value: (CORE_OCCASIONS.length - undressed.length) / CORE_OCCASIONS.length,
      note:
        undressed.length > 0
          ? `No complete look for ${undressed.map((rule) => rule.name).join(', ')}`
          : 'A complete look for every core occasion',
    },
    {
      key: 'flattering',
      label: 'Flatters the build',
      weight: 10,
      value: average(flatter),
      note: `${percent(share(flatter, (value) => value >= 0.6) ?? 0)} of clothes work in your favour`,
    },
    {
      key: 'quality',
      label: 'Quality',
      weight: 8,
      value: average(worn.map(pieceQuality)),
      note: 'Tier and fibre content',
    },
    {
      key: 'redundancy',
      label: 'Few duplicates',
      weight: 5,
      value: clothes.length === 0 ? undefined : clamp01(1 - duplicates / clothes.length / 0.4),
      note:
        biggest && biggest.count > 2
          ? `${biggest.count} ${describeGroup(biggest.sample)} are alike`
          : 'No more than a spare of anything',
      focus: biggest && biggest.count > 2 ? groupFocus(biggest.sample) : undefined,
    },
    {
      key: 'rotation',
      label: 'In rotation',
      weight: 5,
      value: logged && rotation !== undefined ? clamp01(rotation / 0.6) : undefined,
      note: logged
        ? `${percent(rotation ?? 0)} of owned pieces worn in ${RECENT_DAYS} days`
        : 'Counts after two weeks of logged wears',
    },
    {
      key: 'basics',
      label: 'Basics and statements',
      weight: 4,
      value: basics === undefined ? undefined : clamp01(1 - Math.abs(basics - 0.65) / 0.35),
      note: basics === undefined ? undefined : `${percent(basics)} plain neutral basics`,
    },
    {
      key: 'brands',
      label: 'Brand spread',
      weight: 3,
      value: branded === 0 ? undefined : clamp01(1 - (leadShare - 0.5) / 0.5),
      note: lead ? `${lead.name} makes up ${percent(leadShare)}` : undefined,
    },
    {
      key: 'shoes',
      label: 'Shoes for every level',
      weight: 3,
      value: shoes.length === 0 ? 0 : 1 - missingShoes.length / 4,
      note:
        missingShoes.length > 0
          ? `No ${missingShoes.join(' or ')}`
          : 'Sneakers, smart shoes, sandals and sports shoes',
    },
    {
      key: 'evenness',
      label: 'Wear evenness',
      weight: 2,
      value:
        logged && totalWears > 0 ? clamp01(1 - (topFifth / totalWears - 0.4) / 0.5) : undefined,
      note: logged
        ? `The most-worn fifth gets ${percent(totalWears === 0 ? 0 : topFifth / totalWears)} of wears`
        : 'Counts after two weeks of logged wears',
    },
    {
      key: 'novelty',
      label: 'Outfit variety',
      weight: 2,
      value: logged ? combos / recentLogs.length : undefined,
      note: logged
        ? `${combos} different outfits in ${recentLogs.length} days worn`
        : 'Counts after two weeks of logged wears',
    },
    {
      key: 'care',
      label: 'Easy care',
      weight: 3,
      value: careLoad === undefined ? undefined : clamp01(1 - careLoad * 1.5),
      note: `${clothes.filter((p) => careOf(p) >= 0.5).length} pieces need ironing, steaming or special care`,
    },
    {
      key: 'comfort',
      label: 'Comfort',
      weight: 3,
      value: average(clothes.map((p) => clamp01(0.6 * (1 - p.cling / 2) + 0.4 * breathability(p)))),
      note: 'Cuts that don’t cling, cloth that breathes',
    },
    {
      key: 'climate',
      label: 'Indian climate',
      weight: 4,
      value: breathable === undefined ? undefined : clamp01(breathable / 0.6),
      note:
        breathable === undefined
          ? undefined
          : `${percent(breathable)} of clothes breathe in the heat`,
    },
    {
      key: 'style',
      label: 'Coherent style',
      weight: 3,
      value: average([houseFits, withFabric === 0 ? undefined : mainTextiles / withFabric]),
      note:
        houseFits === undefined
          ? undefined
          : `${percent(houseFits)} in regular, straight, boxy or relaxed fits`,
    },
  ]
  return combine(parts)
}
