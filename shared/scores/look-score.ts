/**
 * The look score: how good one outfit is, out of 10, on ten parameters. Eight come from the
 * stylist's own look scoring (stylist/scoring.ts, used as is), turned from signed totals into
 * 0..1; quality comes from tiers and fibres, personal taste from the owner's save / wear / skip
 * feedback (left out until there is some).
 *
 * The context is where the look is worn: a trip day's date, label ("Night", "Kayaking"), dress
 * code and notes set the kind of day (party, date, everyday, street) and the occasions that
 * suit it; a trip's climate overrides the calendar season (Goa in December is hot).
 */
import { maxBy, sumBy } from 'es-toolkit'
import { blendSeason, seasonOf } from '../calendar/seasons.ts'
import type { Feedback, Item, Weather } from '../model/schema.ts'
import { tasteNote, tasteOf } from '../outfit-ideas/taste.ts'
import type { Day, Env } from '../stylist/candidates.ts'
import { buildEnv, occasionIdsFor } from '../stylist/candidates.ts'
import type { StylistContext } from '../stylist/context.ts'
import type { DayType } from '../stylist/day-types.ts'
import { DAY_PHRASES, DAY_STYLES, DAY_TYPE_LABELS, WEATHER_SEASONS } from '../stylist/day-types.ts'
import type { GarmentProfile } from '../stylist/garment.ts'
import type { Look, StyleParameter } from '../stylist/scoring.ts'
import { scoreLook, summarise } from '../stylist/scoring.ts'
import { pieceQuality } from './pieces.ts'
import type { Score, ScorePart } from './score.ts'
import { average, clamp01, combine } from './score.ts'

export type LookContext = {
  /** YYYY-MM-DD. */
  date: string
  /** Everything that describes the occasion: look label, row label, dress code, notes. */
  text?: string
  climate?: Weather
}

type Mapped = {
  key: string
  label: string
  weight: number
  from: readonly StyleParameter[]
  /** A signed total of ±span maps to 1 or 0; 0 maps to 0.5. */
  span: number
}

const MAPPED: readonly Mapped[] = [
  { key: 'colour', label: 'Colour match', weight: 15, from: ['colour'], span: 1.2 },
  { key: 'texture', label: 'Texture match', weight: 12, from: ['fabric'], span: 1 },
  {
    key: 'silhouette',
    label: 'Silhouette and proportion',
    weight: 15,
    from: ['silhouette', 'proportion', 'neckline'],
    span: 1.8,
  },
  { key: 'fit', label: 'Fit', weight: 8, from: ['fit'], span: 1 },
  {
    key: 'occasion',
    label: 'Occasion and dress level',
    weight: 12,
    from: ['occasion', 'formality'],
    span: 1.6,
  },
  { key: 'weather', label: 'Weather comfort', weight: 10, from: ['season'], span: 0.9 },
  { key: 'footwear', label: 'Footwear pairing', weight: 6, from: ['footwear'], span: 0.6 },
  { key: 'pattern', label: 'Pattern balance', weight: 5, from: ['pattern'], span: 0.8 },
]

const QUALITY_WEIGHT = 7
const TASTE_WEIGHT = 10

type Occasion = { type: DayType; occasions?: readonly string[] }

/**
 * The kind of day a trip look is for, read off its words. Words are matched by their start, so
 * "partywear", "beachwear" and "adventurewear" count too; a "day to night" look is a smart
 * everyday look rather than a date.
 */
export function occasionOf(text: string): Occasion {
  const has = (pattern: RegExp) => pattern.test(text)
  if (has(/\b(part(y|ies)|club|nye|new year|danc)/))
    return { type: 'party', occasions: ['party', 'evening out', 'events'] }
  if (has(/\b(casino|dinner|date\b|fine dining|restaurant)/))
    return { type: 'date', occasions: ['date', 'evening out', 'smart casual', 'party'] }
  if (has(/\b(trek|hik(e|ing)|waterfall|adventure|dudhsagar|fort\b|explor)/))
    return { type: 'street', occasions: ['adventure', 'travel', 'casual'] }
  if (has(/\b(beach|sea\b|water|kayak|swim|snorkel|cruise|boat)/))
    return { type: 'everyday', occasions: ['beach', 'weekend', 'travel', 'casual'] }
  if (has(/\bday.to.night\b|\bsmart.casual|\belevated/))
    return { type: 'everyday', occasions: ['smart casual', 'weekend', 'casual'] }
  if (has(/\b(night|evening)\b/))
    return { type: 'date', occasions: ['date', 'evening out', 'smart casual'] }
  return { type: 'everyday' }
}

/** Splits an outfit's pieces into a look: an open shirt over a tee counts as the layer. */
function toLook(pieces: readonly GarmentProfile[]): Partial<Look> {
  const tops = pieces.filter((p) => p.slot === 'top')
  const layer =
    pieces.find((p) => p.slot === 'layer') ??
    (tops.length > 1 ? tops.find((p) => p.noun === 'shirt') : undefined)
  const top = tops.find((p) => p !== layer) ?? tops[0]
  return {
    layer: layer === top ? undefined : layer,
    top,
    bottom: pieces.find((p) => p.slot === 'bottom'),
    shoes: pieces.find((p) => p.slot === 'shoes'),
  }
}

export type LookScorer = (itemIds: readonly string[], context: LookContext) => Score

/**
 * Scores pieces that may not be in the closet (a stylist's ideal look, described rather than
 * owned). Curated pieces were picked for the look's occasion and weather, so they're treated as
 * tagged for both, as the owner's own pieces usually are; there's no feedback on them, so personal
 * taste is left out.
 */
export type ItemScorer = (
  items: readonly Item[],
  context: LookContext,
  options?: { curated?: boolean },
) => Score

export function lookScorer(ctx: StylistContext, feedback: readonly Feedback[]): LookScorer {
  const score = itemScorer(ctx, feedback)
  const byId = new Map(ctx.items.map((item) => [item.id, item]))
  return (itemIds, context) =>
    score(
      itemIds.flatMap((id) => {
        const item = byId.get(id)
        return item ? [item] : []
      }),
      context,
    )
}

export function itemScorer(ctx: StylistContext, feedback: readonly Feedback[]): ItemScorer {
  const envs = new Map<string, Env>()
  const envFor = (climate: Weather | undefined) => {
    const key = climate ?? 'calendar'
    let env = envs.get(key)
    if (!env) {
      env = buildEnv(ctx, { weekStart: ctx.today, includeWishlist: true, weather: climate })
      envs.set(key, env)
    }
    return env
  }
  const taste = tasteOf(feedback)

  return (items, context, options = {}) => {
    const env = envFor(context.climate)
    const occasion = occasionOf((context.text ?? '').toLowerCase())
    const curatedFor = options.curated ? occasionIdsFor(ctx, occasion.occasions ?? []) : []
    const pieces = items.map((item) =>
      env.profileOf(
        options.curated
          ? {
              ...item,
              occasionIds: [...new Set([...item.occasionIds, ...curatedFor])],
              weather: context.climate ? [context.climate] : item.weather,
            }
          : item,
      ),
    )
    const look = toLook(pieces)
    const worn = pieces.filter((p) => p.slot !== 'accessory' && p.slot !== 'other')
    const quality: ScorePart = {
      key: 'quality',
      label: 'Quality',
      weight: QUALITY_WEIGHT,
      value: average(worn.map(pieceQuality)),
      note: 'Tier and fibre content of the pieces',
    }

    const { top, bottom, shoes, layer } = look
    if (!top || !bottom || !shoes) {
      const missing = !top ? 'a top' : !bottom ? 'bottoms' : 'shoes'
      return combine([quality], {
        max: !shoes && top && bottom ? 5 : 4,
        reason: `The look has no ${missing}`,
      })
    }

    const style = DAY_STYLES[occasion.type]
    const weatherSeason = context.climate ? WEATHER_SEASONS[context.climate] : undefined
    const day: Day = {
      date: context.date,
      index: 0,
      type: occasion.type,
      label: DAY_TYPE_LABELS[occasion.type],
      phrase: DAY_PHRASES[occasion.type],
      style,
      season: weatherSeason ?? seasonOf(context.date),
      blend: weatherSeason ? undefined : blendSeason(context.date),
    }
    const dayEnv: Env = occasion.occasions
      ? {
          ...env,
          dayOccasions: {
            ...env.dayOccasions,
            [occasion.type]: occasionIdsFor(ctx, occasion.occasions),
          },
        }
      : env
    const full: Look = { layer, top, bottom, shoes }
    const scored = scoreLook(full, day, dayEnv, 0)
    const reasons = summarise(scored.notes)
    const totals = new Map<StyleParameter, number>()
    for (const note of scored.notes)
      totals.set(note.parameter, (totals.get(note.parameter) ?? 0) + note.score)

    const parts: ScorePart[] = MAPPED.map((mapped) => {
      const total = sumBy(mapped.from, (key) => totals.get(key) ?? 0)
      const strongest = maxBy(
        reasons.filter((reason) => mapped.from.includes(reason.parameter)),
        (reason) => Math.abs(reason.score),
      )
      return {
        key: mapped.key,
        label: mapped.label,
        weight: mapped.weight,
        value: clamp01(0.5 + total / (2 * mapped.span)),
        note: strongest?.text,
      }
    })
    const liked = options.curated ? undefined : tasteNote(full, taste)
    parts.push(quality, {
      key: 'taste',
      label: 'Personal taste',
      weight: TASTE_WEIGHT,
      value: liked ? clamp01(0.5 + liked.score / 1.8) : undefined,
      note: liked?.text ?? (options.curated ? undefined : 'No feedback on these pieces yet'),
    })
    return combine(parts)
  }
}
