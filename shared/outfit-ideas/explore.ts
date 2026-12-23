/**
 * The outfit generator. The owner picks tags (tags.ts), or a festival (festivals.ts) that stands
 * in for the occasion and adds what the day asks of the clothes; after every pick the five tags most worth
 * adding next are predicted from what the closet can actually make; on submit, a handful of
 * different looks are built with the stylist's scoring (stylist/look-search.ts), each with its
 * reasons, steered by the owner's feedback (taste.ts).
 *
 * Predictions come from the looks themselves: for the current tags, the best few dozen looks are
 * found, and a tag is worth suggesting when it narrows them without emptying them (about half the
 * good looks have it), so every suggested tag leads somewhere.
 *
 * Pieces come from the closet, the wishlist or both (`PieceSources`). With both, every look mixes
 * them: at least one owned piece and one from the wishlist, so it shows what a wishlist piece
 * would be worn with. The closet alone and the wishlist alone already cover the pure looks, and
 * without the rule the curated wishlist crowds the closet out of every result. Owned pieces still
 * win a close call (candidates.ts), so the looks lean on as few new pieces as they can.
 *
 * Like the planner, everything is a pure function of the closet data, the tags and the seed.
 */
import { sum, sumBy } from 'es-toolkit'
import { seasonOf } from '../calendar/seasons.ts'
import type { Feedback, Item, Season } from '../model/schema.ts'
import type { StylistContext } from '../stylist/context.ts'
import type { GarmentProfile } from '../stylist/garment.ts'
import type { LookPieces, LookSearchResult } from '../stylist/look-search.ts'
import { dayFit, searchLooks } from '../stylist/look-search.ts'
import type { LookReason } from '../stylist/scoring.ts'
import { festivalBoost, festivalJudge } from './festivals.ts'
import type { IdeaRequest, IdeaTag, IdeaTagKind, PieceSources } from './tags.ts'
import {
  IDEA_MOODS,
  IDEA_OCCASIONS,
  allPieces,
  clothes,
  ideaTags,
  readIdeaTags,
  splitTag,
} from './tags.ts'
import { clamp, tasteNote, tasteOf } from './taste.ts'

export type IdeaOptions = PieceSources & {
  tags: readonly string[]
  /** YYYY-MM-DD, the owner's local date. */
  today: string
  feedback?: readonly Feedback[]
  seed?: number
  /** How many different looks to return, best first. */
  count?: number
}

export type OutfitIdea = {
  /** Sorted ids of the core pieces (no accessory): identifies the combination. */
  key: string
  /** In wearing order: layer, top, bottoms, shoes, then an accessory. */
  itemIds: string[]
  score: number
  reasons: LookReason[]
  /** The stylist's total per parameter, kept with feedback for learning later. */
  scores: Record<string, number>
  /** A saved outfit with exactly these core pieces. */
  outfitId?: string
  onWishlist: boolean
}

export type IdeaExploration = {
  request: IdeaRequest
  season: Season
  available: number
  missing: LookSearchResult['missing']
  /** Different looks, best first. */
  looks: OutfitIdea[]
  /** The tags most worth adding next. */
  next: IdeaTag[]
}

const contains = (look: LookPieces, test: (p: GarmentProfile) => boolean, shoes = false) =>
  (shoes ? allPieces(look) : clothes(look)).some(test)

/** Whether a look already answers a tag (used for the hard filters and the predictions). */
function answers(look: LookPieces, kind: IdeaTagKind, key: string): boolean {
  switch (kind) {
    case 'mood':
      return IDEA_MOODS[key]?.test(look) ?? false
    case 'piece':
      return contains(look, (p) => p.item.categoryId === key, true)
    case 'colour':
      return contains(look, (p) => p.item.colors.some((color) => color.family === key))
    case 'fabric':
      return contains(look, (p) => p.fabric?.textile === key)
    default:
      return true
  }
}

function requestTags(request: IdeaRequest): [IdeaTagKind, string][] {
  return [
    ...request.moods.map((key): [IdeaTagKind, string] => ['mood', key]),
    ...request.categoryIds.map((key): [IdeaTagKind, string] => ['piece', key]),
    ...request.colours.map((key): [IdeaTagKind, string] => ['colour', key]),
    ...request.fabrics.map((key): [IdeaTagKind, string] => ['fabric', key]),
  ]
}

const differs = (a: readonly string[], b: readonly string[]) =>
  a.filter((id) => !b.includes(id)).length

/** Looks for the tags, plus the tags worth adding next. */
export function exploreIdeas(ctx: StylistContext, options: IdeaOptions): IdeaExploration {
  const request = readIdeaTags(options.tags)
  const taste = tasteOf(options.feedback ?? [])
  const wanted = requestTags(request)
  const { occasion, festival } = request
  const mixed = (options.includeCloset ?? true) && (options.includeWishlist ?? false)

  const result = searchLooks(
    ctx,
    {
      date: options.today,
      type: occasion.type,
      label: occasion.label,
      phrase: occasion.phrase,
      formality: occasion.formality,
      occasions: occasion.occasions,
      season: request.season,
      weather: request.weather,
      includeWishlist: options.includeWishlist,
      includeCloset: options.includeCloset,
      ethnic: festival?.ethnic,
      seed: options.seed ?? 1,
      boost: (p) => {
        let boost = 0.2 * clamp(taste.items.get(p.item.id) ?? 0, -3, 3)
        if (festival) boost += festivalBoost(festival, p)
        for (const [kind, key] of wanted) {
          if (kind === 'piece' && p.item.categoryId === key) boost += 2.5
          if (p.slot === 'shoes') continue
          if (kind === 'colour' && p.item.colors.some((color) => color.family === key)) boost += 1.5
          if (kind === 'fabric' && p.fabric?.textile === key) boost += 2
        }
        return boost
      },
      judge: (look) => {
        if (mixed) {
          const pieces = allPieces(look)
          const wished = pieces.filter((p) => p.item.status === 'wishlist').length
          if (wished === 0 || wished === pieces.length) return undefined
        }
        const notes: LookReason[] = []
        if (festival) {
          const festive = festivalJudge(festival, look)
          if (!festive) return undefined
          notes.push(...festive)
        }
        for (const [kind, key] of wanted) {
          if (!answers(look, kind, key)) return undefined
          const mood = kind === 'mood' ? IDEA_MOODS[key] : undefined
          if (mood) notes.push({ parameter: 'aesthetic', score: 0.3, text: mood.text })
        }
        const ids = allPieces(look).map((p) => p.item.id)
        if (taste.skipped.some((skipped) => ids.every((id) => skipped.includes(id))))
          return undefined
        const note = tasteNote(look, taste)
        if (note) notes.push(note)
        return notes
      },
    },
    800,
  )

  // Variety first: each top once, a layer or bottoms at most twice, shoes three times; then twice
  // those limits, then anything at least two pieces different.
  const count = options.count ?? 18
  const picked: (typeof result.looks)[number][] = []
  const uses = new Map<string, number>()
  const caps = { top: 1, layer: 2, bottom: 2, shoes: 3 } as const
  const slots = (look: LookPieces) =>
    (Object.keys(caps) as (keyof typeof caps)[]).flatMap((slot) => {
      const p = look[slot]
      return p ? [{ slot, id: p.item.id }] : []
    })
  for (const stretch of [1, 2, Infinity]) {
    for (const look of result.looks) {
      if (picked.length >= count) break
      if (picked.includes(look)) continue
      const parts = slots(look.pieces)
      if (parts.some(({ slot, id }) => (uses.get(id) ?? 0) >= caps[slot] * stretch)) continue
      if (picked.some((other) => differs(look.itemIds, other.itemIds) < 2)) continue
      picked.push(look)
      for (const { id } of parts) uses.set(id, (uses.get(id) ?? 0) + 1)
    }
  }
  const byId = new Map(ctx.items.map((item) => [item.id, item]))
  // Festivals leave the cap and sunglasses off, except the casual ones (Holi, kite flying).
  const accessory =
    result.evening || (festival && !festival.casual) ? undefined : result.accessories[0]
  const looks = picked.map((look): OutfitIdea => {
    const itemIds = accessory ? [...look.itemIds, accessory] : look.itemIds
    return {
      key: look.key,
      itemIds,
      score: look.score,
      reasons: look.reasons,
      scores: Object.fromEntries(look.reasons.map((reason) => [reason.parameter, reason.score])),
      outfitId: look.outfitId,
      onWishlist: itemIds.some((id) => byId.get(id)?.status === 'wishlist'),
    }
  })

  return {
    request,
    season: result.season,
    available: result.available,
    missing: result.missing,
    looks,
    next: predictTags(ctx, request, result, options),
  }
}

/**
 * The five tags most worth adding next. Occasions are judged by how well the current looks suit
 * them, seasons by how many looks they keep; any other tag by how it splits the best looks: one
 * that about half of them answer narrows the choice without emptying it.
 */
function predictTags(
  ctx: StylistContext,
  request: IdeaRequest,
  result: LookSearchResult,
  options: IdeaOptions,
): IdeaTag[] {
  const top = result.looks.slice(0, 40)
  if (top.length === 0) return []
  const weights = top.map((_, index) => 1 / (1 + index / 8))
  const total = sum(weights)
  const share = (test: (look: LookPieces) => boolean) =>
    sumBy(top, (look, index) => (test(look.pieces) ? (weights[index] ?? 0) : 0)) / total
  const selected = new Set(options.tags)
  const chosenMoods = new Set(request.moods)
  const blocked = new Set(request.moods.flatMap((key) => IDEA_MOODS[key]?.conflicts ?? []))
  const when = request.season !== undefined || request.weather !== undefined
  const current = seasonOf(options.today)
  const byId = new Map<string, Item>(ctx.items.map((item) => [item.id, item]))

  const scored: { tag: IdeaTag; value: number }[] = []
  for (const tag of ideaTags(ctx, options)) {
    if (selected.has(tag.id)) continue
    const [kind, key] = splitTag(tag.id) ?? []
    if (!kind || key === undefined) continue
    let value: number
    if (kind === 'occasion') {
      if (request.occasionChosen) continue
      const occasion = IDEA_OCCASIONS[key]
      if (!occasion) continue
      value =
        sumBy(
          top,
          (look, index) =>
            dayFit(look.pieces, occasion.type, occasion.formality) * (weights[index] ?? 0),
        ) / total
    } else if (kind === 'season') {
      if (when) continue
      value =
        0.8 *
        (key === current ? 1 : 0.5) *
        share((look) =>
          allPieces(look).every((p) => {
            const seasons = byId.get(p.item.id)?.seasons ?? []
            return seasons.length === 0 || seasons.some((season) => season === key)
          }),
        )
    } else if (kind === 'weather' || kind === 'festival') {
      continue
    } else {
      if (kind === 'mood' && (chosenMoods.has(key) || blocked.has(key))) continue
      const p = share((look) => answers(look, kind, key))
      if (p <= 0.02 || p >= 0.95) continue
      value = 1.6 * p ** 0.6 * (1 - p)
    }
    if (value > 0) scored.push({ tag, value })
  }

  scored.sort((a, b) => b.value - a.value || a.tag.label.localeCompare(b.tag.label))
  const caps: Partial<Record<IdeaTagKind, number>> = { occasion: 1, season: 1 }
  const perKind = new Map<IdeaTagKind, number>()
  const next: IdeaTag[] = []
  for (const strict of [true, false]) {
    for (const { tag } of scored) {
      if (next.length >= 5) break
      if (next.includes(tag)) continue
      const used = perKind.get(tag.kind) ?? 0
      if (strict && used >= (caps[tag.kind] ?? 2)) continue
      next.push(tag)
      perKind.set(tag.kind, used + 1)
    }
  }
  return next
}
