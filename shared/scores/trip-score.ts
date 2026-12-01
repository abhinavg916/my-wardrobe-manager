/**
 * Day and trip scores, out of 10.
 *
 * A day is mostly the average of its looks, plus whether each look suits its activity
 * (water days want quick-dry cloth and sandals, casinos and clubs want closed shoes and long
 * trousers, waterfalls want grip), how easily the day's looks flow into each other (shared
 * pieces mean only a layer or the shoes change), and how much of it is already owned.
 *
 * A trip adds what only shows across days: variety, how light the packing is, how well the
 * pieces mix and match, whether every planned activity is dressed, the climate, how much is
 * owned and how much care the pieces need on the road.
 */
import type { Feedback, Weather } from '../model/schema.ts'
import { seasonOf } from '../calendar/seasons.ts'
import type { StylistContext } from '../stylist/context.ts'
import { NEUTRALS, profileLookup } from '../stylist/context.ts'
import type { GarmentProfile } from '../stylist/garment.ts'
import { lookScorer } from './look-score.ts'
import { breathability, careOf } from './pieces.ts'
import type { Score } from './score.ts'
import { average, clamp01, combine } from './score.ts'

export type TripLookInput = {
  /** Identifies the look in the result. */
  key: string
  /** YYYY-MM-DD. */
  date: string
  /** Look label, row label and dress code, for the occasion and activity. */
  text: string
  /**
   * What the day holds when it's this look's alone (the row's places): only used to keep
   * proposed looks fit for every activity (trip-upgrades.ts), never for the scores.
   */
  places?: string
  /** The outfit's pieces; absent when the look has no outfit yet. */
  itemIds?: readonly string[]
}

export type TripScores = {
  trip: Score
  days: Map<string, Score>
  looks: Map<string, Score>
}

export type Activity = 'water' | 'rugged' | 'venue'

const ACTIVITY_WORDS: readonly [Activity, RegExp][] = [
  ['venue', /\b(casino|club|dinner|fine dining|wedding|event|nye|new year|part(y|ies))/],
  ['rugged', /\b(trek|hik(e|ing)|waterfall|dudhsagar|adventure|fort\b|explor|rocky)/],
  ['water', /\b(kayak|swim|snorkel|water sport|water exposure|beach|sea\b|boat|cruise)/],
]

/** Every activity the words mention. */
export const activitiesOf = (text: string): Activity[] =>
  ACTIVITY_WORDS.flatMap(([activity, words]) => (words.test(text) ? [activity] : []))

/** The activity that sets the look (venue before trail before water). */
export const activityOf = (text: string): Activity | undefined => activitiesOf(text)[0]

const quickDry = (p: GarmentProfile) =>
  p.fabric?.textile === 'performance' || p.specialist === 'swim' || p.specialist === 'sport'

/** 0..1: whether a look suits what the day holds. */
export function activityFit(pieces: readonly GarmentProfile[], activity: Activity): number {
  const top = pieces.find((p) => p.slot === 'top')
  const bottom = pieces.find((p) => p.slot === 'bottom')
  const shoes = pieces.find((p) => p.slot === 'shoes')
  const checks: boolean[] = []
  if (activity === 'water') {
    checks.push(
      bottom !== undefined &&
        (bottom.bottom === 'shorts' || quickDry(bottom)) &&
        bottom.bottom !== 'jeans',
      shoes !== undefined && (shoes.shoe === 'sandal' || quickDry(shoes)),
      top !== undefined && (breathability(top) >= 0.7 || quickDry(top)),
    )
  } else if (activity === 'rugged') {
    checks.push(
      shoes !== undefined &&
        (quickDry(shoes) ||
          shoes.shoe === 'sneaker' ||
          shoes.shoe === 'court' ||
          shoes.shoe === 'chunky' ||
          shoes.shoe === 'boot' ||
          shoes.shoe === 'sandal'),
      bottom !== undefined && bottom.bottom !== 'tailored',
    )
  } else {
    checks.push(
      shoes !== undefined && shoes.shoe !== 'sandal',
      bottom !== undefined && bottom.bottom !== 'shorts' && bottom.bottom !== 'joggers',
      top !== undefined && (top.formality >= 2.75 || top.neckline !== 'crew'),
    )
  }
  return checks.filter(Boolean).length / checks.length
}

const unique = <T>(values: readonly T[]) => [...new Set(values)]

export function scoreTrip(
  ctx: StylistContext,
  feedback: readonly Feedback[],
  looks: readonly TripLookInput[],
  climate?: Weather,
): TripScores {
  const scoreOf = lookScorer(ctx, feedback)
  const profileOf = profileLookup(ctx.categories)
  const byId = new Map(ctx.items.map((item) => [item.id, item]))
  const piecesOf = (ids: readonly string[] = []) =>
    ids.flatMap((id) => {
      const item = byId.get(id)
      return item ? [profileOf(item)] : []
    })

  const lookScores = new Map<string, Score>()
  const activityScores = new Map<string, number | undefined>()
  for (const look of looks) {
    if (!look.itemIds) continue
    const text = look.text.toLowerCase()
    lookScores.set(look.key, scoreOf(look.itemIds, { date: look.date, text, climate }))
    const activity = activityOf(text)
    activityScores.set(
      look.key,
      activity ? activityFit(piecesOf(look.itemIds), activity) : undefined,
    )
  }

  const dates = unique(looks.map((look) => look.date))
  const days = new Map<string, Score>()
  for (const date of dates) {
    const dayLooks = looks.filter((look) => look.date === date)
    const dressed = dayLooks.filter((look) => look.itemIds)
    const sets = dressed.map((look) => new Set(look.itemIds))
    const flows = sets.slice(1).map((set, index) => {
      const previous = sets[index] ?? new Set<string>()
      return 0.4 + 0.3 * Math.min(2, [...set].filter((id) => previous.has(id)).length)
    })
    const ids = unique(dressed.flatMap((look) => look.itemIds ?? []))
    const owned = ids.filter((id) => byId.get(id)?.status !== 'wishlist').length
    days.set(
      date,
      combine(
        [
          {
            key: 'looks',
            label: 'Look quality',
            weight: 70,
            value: average(dressed.map((look) => (lookScores.get(look.key)?.value ?? 0) / 10)),
            note:
              dressed.length === dayLooks.length
                ? dressed.length === 1
                  ? 'The day’s look'
                  : `Average of ${dressed.length} looks`
                : `${dressed.length} of ${dayLooks.length} looks have an outfit`,
          },
          {
            key: 'activity',
            label: 'Activity fit',
            weight: 15,
            value: average(dressed.map((look) => activityScores.get(look.key))),
            note: 'Water, rugged and dress-code days get the right cloth and shoes',
          },
          {
            key: 'flow',
            label: 'Day-to-night flow',
            weight: 10,
            value: average(flows),
            note: 'Pieces carried from one look to the next save a change',
          },
          {
            key: 'ready',
            label: 'Ready to wear',
            weight: 5,
            value: ids.length > 0 ? owned / ids.length : undefined,
            note: `${owned} of ${ids.length} pieces owned`,
          },
        ],
        dressed.length === 0 ? { max: 4, reason: 'No look is dressed yet' } : undefined,
      ),
    )
  }

  const dressed = looks.filter((look) => look.itemIds)
  const ids = unique(dressed.flatMap((look) => look.itemIds ?? []))
  const pieces = piecesOf(ids)
  const worn = pieces.filter((p) => p.slot !== 'accessory' && p.slot !== 'other')
  const tops = dressed.map((look) => piecesOf(look.itemIds).find((p) => p.slot === 'top'))
  const topIds = tops.flatMap((p) => (p ? [p.item.id] : []))
  const repeats = dressed.slice(1).filter((look, index) => {
    const previous = dressed[index]
    const top = tops[index + 1]?.item.id
    return previous !== undefined && previous.date !== look.date && top === tops[index]?.item.id
  }).length
  const colours = unique(tops.flatMap((p) => (p?.family ? [p.family] : [])))
  const shoes = pieces.filter((p) => p.slot === 'shoes').length
  const heavy = worn.filter((p) => p.weight === 'heavy').length
  const uses = new Map<string, number>()
  for (const look of dressed)
    for (const id of look.itemIds ?? []) uses.set(id, (uses.get(id) ?? 0) + 1)
  const reused = ids.filter((id) => (uses.get(id) ?? 0) >= 2).length
  const neutral = worn.filter((p) => p.family !== undefined && NEUTRALS.has(p.family)).length
  const covered = looks.filter((look) => {
    if (!look.itemIds) return false
    const score = lookScores.get(look.key)
    const occasion = score?.parts.find((part) => part.key === 'occasion')?.value ?? 0
    const activity = activityScores.get(look.key)
    return occasion >= 0.5 && (activity === undefined || activity >= 0.6)
  }).length
  const season = climate ? undefined : seasonOf(looks[0]?.date ?? ctx.today)
  const hot =
    climate === 'hot' || climate === 'rainy' || season === 'summer' || season === 'monsoon'
  const cold = climate === 'cold' || season === 'winter'
  const owned = ids.filter((id) => byId.get(id)?.status !== 'wishlist').length
  const care = average(worn.map(careOf))
  const fussy = worn.filter((p) => careOf(p) >= 0.5).length
  const perLook = dressed.length > 0 ? worn.length / dressed.length : 0

  const trip = combine(
    [
      {
        key: 'looks',
        label: 'Look quality',
        weight: 25,
        value: average(dressed.map((look) => (lookScores.get(look.key)?.value ?? 0) / 10)),
        note: `Average of ${dressed.length} looks`,
      },
      {
        key: 'variety',
        label: 'Variety',
        weight: 15,
        value: average([
          dressed.length > 0 ? unique(topIds).length / dressed.length : undefined,
          dressed.length > 1 ? 1 - repeats / (dressed.length - 1) : undefined,
          dressed.length > 0
            ? Math.min(1, colours.length / Math.min(5, dressed.length))
            : undefined,
        ]),
        note: `${unique(topIds).length} different tops in ${colours.length} colours`,
      },
      {
        key: 'volume',
        label: 'Volume (packing)',
        weight: 15,
        value:
          dressed.length === 0
            ? undefined
            : average([
                clamp01((4 - perLook) / 2.5),
                shoes <= 3 ? 1 : shoes === 4 ? 0.6 : shoes === 5 ? 0.3 : 0,
                worn.length > 0 ? 1 - heavy / worn.length : undefined,
              ]),
        note: `${ids.length} pieces for ${dressed.length} looks, ${shoes} pairs of shoes`,
      },
      {
        key: 'mix',
        label: 'Mix and match',
        weight: 10,
        value:
          ids.length === 0
            ? undefined
            : average([
                clamp01(reused / ids.length / 0.5),
                worn.length > 0 ? clamp01(neutral / worn.length / 0.7) : undefined,
              ]),
        note: `${reused} pieces worn in more than one look`,
      },
      {
        key: 'coverage',
        label: 'Dress-code coverage',
        weight: 10,
        value: looks.length > 0 ? covered / looks.length : undefined,
        note: `${covered} of ${looks.length} looks fit their occasion`,
      },
      {
        key: 'climate',
        label: 'Climate fit',
        weight: 10,
        value:
          worn.length === 0
            ? undefined
            : hot
              ? clamp01((average(worn.map(breathability)) ?? 0.5) - 0.35) / 0.5
              : cold
                ? clamp01(
                    (average(worn.map((p) => p.warmth)) ?? 0.3) / 0.6 +
                      (worn.some((p) => p.slot === 'layer') ? 0.2 : 0),
                  )
                : undefined,
        note: hot ? 'Breathable cloth for the heat' : cold ? 'Warm layers for the cold' : undefined,
      },
      {
        key: 'ready',
        label: 'Ready to wear',
        weight: 10,
        value: ids.length > 0 ? owned / ids.length : undefined,
        note: `${owned} of ${ids.length} pieces owned`,
      },
      {
        key: 'care',
        label: 'Care on the go',
        weight: 5,
        value: care === undefined ? undefined : clamp01(1 - care * 1.5),
        note: `${fussy} pieces need ironing, steaming or keeping dry`,
      },
    ],
    dressed.length === 0 ? { max: 4, reason: 'No look is dressed yet' } : undefined,
  )
  return { trip, days, looks: lookScores }
}
