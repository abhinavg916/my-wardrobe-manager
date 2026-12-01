/**
 * Scoring a look on sixteen parameters (STYLE_PARAMETERS). Each contributes small signed scores
 * with a one-line reason, and the strongest reason per parameter is shown.
 *
 * The brief, as a stylist and textile expert would put it for the owner's build: a rectangle
 * frame whose shoulders, waist and hips read about the same width, with some softness at the
 * midsection. Every look tries to
 *   - build the shoulder line (collars that stand, structure, boxy cuts, open layers; never a
 *     dropped shoulder seam),
 *   - keep the chest clean (fabrics with body, not thin clingy jersey on its own),
 *   - skim the waist (regular cuts with a little ease, no hard colour break or rigid waistband
 *     on show, hems that stop at the hip),
 *   - lengthen the leg (straight or regular legs, mid or high rise, trousers and shoes in one
 *     tone),
 * while staying comfortable for the season and relaxed rather than formal (resort, not office).
 * The owner's measurements live in their profile (db.json, My profile); the scoring itself works
 * from these rules. The fabric parameter reads the fabric map (fabrics/fabric-map.ts).
 */
import { daysBetween } from '../calendar/dates.ts'
import { TEXTILE_TRAITS } from '../fabrics/taxonomy.ts'
import { bodyEffect, fabricPairing, layerPairing } from '../fabrics/fabric-map.ts'
import type { Day, Env } from './candidates.ts'
import { seasonFit } from './candidates.ts'
import { capitalise, isAccent } from './context.ts'
import { WEATHER_SEASONS } from './day-types.ts'
import type { GarmentProfile } from './garment.ts'
import { piece } from './garment.ts'
import { shoePairing } from './shoes.ts'

export const STYLE_PARAMETERS = [
  'silhouette',
  'proportion',
  'fit',
  'fabric',
  'colour',
  'pattern',
  'neckline',
  'footwear',
  'formality',
  'occasion',
  'season',
  'category',
  'brand',
  'aesthetic',
  'rotation',
  'history',
] as const
export type StyleParameter = (typeof STYLE_PARAMETERS)[number]

export type LookReason = { parameter: StyleParameter; score: number; text: string }

export type Look = {
  layer?: GarmentProfile
  top: GarmentProfile
  bottom: GarmentProfile
  shoes: GarmentProfile
}

type Add = (parameter: StyleParameter, score: number, text: string) => void

const cap = capitalise

const clothOf = (p: GarmentProfile) => (p.fabric ? TEXTILE_TRAITS[p.fabric.textile] : undefined)
const clothNoun = (p: GarmentProfile) => clothOf(p)?.noun ?? p.noun
const breathOf = (p: GarmentProfile) => clothOf(p)?.breathability ?? p.breathable

const list = (words: readonly string[]) =>
  words.length <= 1 ? (words[0] ?? '') : `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`

export function corePieces(look: Look) {
  return look.layer
    ? [look.layer, look.top, look.bottom, look.shoes]
    : [look.top, look.bottom, look.shoes]
}

function scoreSilhouette({ layer, top }: Look, add: Add) {
  if (layer) {
    const shirt = layer.slot === 'top'
    add(
      'silhouette',
      shirt ? 0.45 : 0.55 + 0.15 * Math.max(0, layer.shoulder - 1),
      shirt
        ? `${cap(piece(layer))} worn open over the tee frames the shoulders and draws a vertical line over the waist`
        : `${cap(piece(layer))} worn open frames the shoulders and draws a vertical line over the waist`,
    )
    if (layer.item.fit === 'oversized' || layer.item.fit === 'relaxed')
      add(
        'silhouette',
        -0.25,
        `${cap(piece(layer))} is cut loose; push the sleeves up so the shoulders still show`,
      )
  } else if (top.shoulder >= 0.6) {
    add(
      'silhouette',
      0.35 * top.shoulder,
      top.item.fit === 'boxy'
        ? `The boxy cut of ${piece(top)} squares the shoulders and skims the waist`
        : top.structured
          ? `${cap(piece(top))} has body, so it holds the shoulder and chest line`
          : `${cap(piece(top))} gives the shoulders some structure`,
    )
  }
  if (top.item.fit === 'relaxed' || top.item.fit === 'oversized')
    add(
      'silhouette',
      top.item.fit === 'oversized' ? -0.8 : -0.4,
      `${cap(piece(top))} drops the shoulder seam below the shoulder, which softens the shoulder line`,
    )
  if (top.cling >= 0.8)
    add(
      'silhouette',
      layer ? -0.15 * top.cling : -0.55 * top.cling,
      layer
        ? `The open layer covers how close ${piece(top)} sits`
        : `${cap(piece(top))} is thin and close: it shows the midsection instead of shaping it`,
    )
  if (top.bandedHem && !layer)
    add(
      'silhouette',
      -0.2,
      `The ribbed hem of ${piece(top)} can gather at the waist; let it sit loose at the hip`,
    )
  add('silhouette', 0, `${cap(piece(top))} keeps a plain, even line`)
}

function scoreProportion({ layer, top, bottom, shoes }: Look, add: Add) {
  if (top.topLength === 'cropped')
    add('proportion', 0.3, `${cap(piece(top))} sits short, so the legs look longer`)
  else if (top.topLength === 'long')
    add('proportion', -0.4, `${cap(piece(top))} runs long and shortens the leg`)
  else add('proportion', 0.2, `${cap(piece(top))} ends at the hip: a third top, two thirds leg`)
  if (bottom.rise === 'high')
    add('proportion', 0.35, `The high rise of ${piece(bottom)} lengthens the leg line`)
  else if (bottom.rise === 'low')
    add('proportion', -0.6, `The low rise of ${piece(bottom)} draws the eye to the midsection`)
  const toneGap = Math.abs(bottom.value - shoes.value)
  if (toneGap <= 0.12)
    add(
      'proportion',
      0.55,
      `${cap(piece(bottom))} and ${piece(shoes)} in one tone make one long leg line`,
    )
  else if (toneGap <= 0.25)
    add(
      'proportion',
      0.25,
      `${cap(piece(bottom))} and ${piece(shoes)} sit close in tone, so the leg reads long`,
    )
  else if (toneGap >= 0.6)
    add(
      'proportion',
      -0.25,
      `The contrast between ${piece(bottom)} and ${piece(shoes)} cuts the leg at the ankle`,
    )
  if (bottom.legLength === 'ankle') {
    if (shoes.shoe === 'boot' || shoes.shoe === 'chelsea')
      add('proportion', -0.25, `Ankle-length ${bottom.noun} leave a gap above boots`)
    else add('proportion', 0.2, `The ankle length shows off ${piece(shoes)}`)
  } else if (bottom.legLength === 'above-knee')
    add('proportion', 0.3, 'Shorts above the knee make the legs look longer')
  else if (bottom.legLength === 'knee')
    add('proportion', -0.1, 'Knee-length shorts cut the leg; keep the shoes low and light')
  if (layer && layer.slot === 'layer' && layer.topLength === 'long')
    add('proportion', -0.3, `${cap(piece(layer))} runs long and shortens the leg`)
}

const FIT_WORDS: Record<string, string> = {
  boxy: 'Boxy',
  regular: 'Regular-fit',
  straight: 'Straight-cut',
  relaxed: 'Relaxed',
  slim: 'Slim',
  oversized: 'Oversized',
}
const LEG_WORDS: Record<string, string> = {
  straight: 'straight-leg',
  regular: 'regular-fit',
  relaxed: 'relaxed',
  slim: 'slim',
  wide: 'wide',
}

function scoreFit({ layer, top, bottom }: Look, add: Add) {
  const fit = top.item.fit
  const topScore =
    fit === 'boxy'
      ? 0.45
      : fit === 'regular'
        ? 0.35
        : fit === 'straight'
          ? 0.3
          : fit === 'relaxed'
            ? -0.1
            : fit === 'slim'
              ? -0.6
              : fit === 'oversized'
                ? -0.7
                : 0
  const legScore =
    bottom.leg === 'straight'
      ? 0.45
      : bottom.leg === 'regular'
        ? 0.35
        : bottom.leg === 'relaxed'
          ? -0.05
          : bottom.leg === 'slim'
            ? -0.5
            : bottom.leg === 'wide'
              ? -0.6
              : 0
  if (fit === 'slim') add('fit', topScore, `A slim ${top.noun} clings at the waist`)
  else if (fit === 'oversized')
    add('fit', topScore, `An oversized ${top.noun} swamps the frame and hides the shoulders`)
  else if (topScore !== 0)
    add(
      'fit',
      topScore,
      `${FIT_WORDS[fit ?? ''] ?? 'Easy'} ${top.noun} over ${LEG_WORDS[bottom.leg ?? ''] ?? ''} ${bottom.noun}: skims the body without clinging`.replace(
        /\s+/g,
        ' ',
      ),
    )
  if (bottom.leg === 'slim')
    add('fit', legScore, `Slim ${bottom.noun} make the top half look heavier`)
  else if (bottom.leg === 'wide') add('fit', legScore, `Wide ${bottom.noun} shorten the leg`)
  else if (bottom.leg === 'relaxed')
    add('fit', legScore, `Relaxed ${bottom.noun} stay comfortable; the straight drop still helps`)
  else if (legScore !== 0)
    add(
      'fit',
      legScore,
      `${cap(LEG_WORDS[bottom.leg ?? ''] ?? '')} ${bottom.noun} keep a clean line`,
    )
  if (bottom.waistband === 'rigid' && top.cling >= 0.8 && !layer)
    add(
      'fit',
      -0.3,
      `A rigid waistband under a thin ${top.noun} shows the midsection; a layer or a looser top covers it`,
    )
  else if (bottom.waistband === 'elastic')
    add('fit', 0.1, `The elastic waist of ${piece(bottom)} keeps it comfortable all day`)
  if (layer && (layer.item.fit === 'slim' || layer.cling >= 1))
    add('fit', -0.3, `${cap(piece(layer))} is too close to wear open over a top`)
  add('fit', 0, `${cap(piece(top))} with ${piece(bottom)}`)
}

function scoreFabric(look: Look, add: Add) {
  const { layer, top, bottom } = look
  // The stylist's map: the top's cloth against the bottoms', and the layer's over the top's.
  const pairing = fabricPairing(top, bottom)
  if (pairing) add('fabric', pairing.score, pairing.text)
  if (layer) {
    const over = layerPairing(layer, top)
    if (over) add('fabric', over.score, over.text)
  }

  // What each cloth does on the owner's build. An open layer is what shows on top, so it speaks
  // for the upper body instead of the top under it.
  const upper = bodyEffect((layer ?? top).fabric, 'upper')
  if (upper) add('fabric', upper.score * (layer ? 0.5 : 0.6), upper.text)
  const lower = bodyEffect(bottom.fabric, 'lower')
  if (lower) add('fabric', lower.score * 0.6, lower.text)

  // Texture up top, smooth below, so the eye goes to the shoulders.
  const upTexture = Math.max(0, ...[layer, top].map((p) => (p ? (clothOf(p)?.texture ?? 0) : 0)))
  const downTexture = clothOf(bottom)?.texture ?? 0
  if (downTexture === 2 && upTexture < 2)
    add('fabric', -0.15, `Textured ${bottom.noun} draw the eye down: keep the texture up top`)
  else if (upTexture === 2 && downTexture === 0)
    add(
      'fabric',
      0.15,
      `Texture up top and smooth ${bottom.noun} below take the eye to the shoulders`,
    )

  // One shiny piece at most.
  const worn = layer ? [layer, top, bottom] : [top, bottom]
  const shiny = worn.filter((p) => (clothOf(p)?.sheen ?? 0) > 0)
  if (shiny.reduce((sum, p) => sum + (clothOf(p)?.sheen ?? 0), 0) >= 3)
    add('fabric', -0.5, `${cap(list(shiny.map((p) => piece(p))))} all shine: keep it to one`)

  // Several surfaces give a plain palette depth.
  const textures = [
    ...new Set(
      corePieces(look)
        .filter((p) => (clothOf(p)?.texture ?? 0) > 0)
        .map(clothNoun),
    ),
  ]
  if (textures.length >= 3) add('fabric', 0.15, `${cap(list(textures))} give the look depth`)
  add('fabric', 0, `${cap(clothNoun(top))} on top, ${clothNoun(bottom)} below`)
}

function scoreColour(look: Look, day: Day, add: Add) {
  const { layer, top, bottom, shoes } = look
  const pieces = corePieces(look)
  const accents = pieces.filter((p) => isAccent(p.family, p.group))
  const families = [...new Set(accents.map((p) => p.family))]
  if (accents.length === 0) add('colour', 0.5, 'All neutrals, so everything goes together')
  else if (families.length === 1 && accents.length === 1)
    add('colour', 0.65, `One accent colour (${families[0]}) on neutrals`)
  else if (families.length === 1) add('colour', 0.25, `A tonal ${families[0]} look`)
  else
    add(
      'colour',
      families.length >= 3 ? -1.8 : -0.8,
      `${cap(list(families.map(String)))} compete for attention`,
    )

  const toneGap = top.value - bottom.value
  const tonalLeg = Math.abs(bottom.value - shoes.value) <= 0.15
  if (toneGap >= 0.2)
    add(
      'colour',
      0.35,
      `A lighter ${top.noun} over deeper ${bottom.noun} lifts the eye to the shoulders`,
    )
  else if (toneGap <= -0.35)
    add(
      'colour',
      tonalLeg ? -0.15 : -0.5,
      `A dark ${top.noun} over light ${bottom.noun} pulls the eye down to the hips`,
    )
  if (Math.abs(toneGap) >= 0.55) {
    if (layer) add('colour', 0.2, `${cap(piece(layer))} bridges the light–dark break at the waist`)
    else add('colour', -0.3, 'A hard light–dark break at the waist cuts the body at its widest')
  }
  if (layer && layer.value <= top.value - 0.25)
    add(
      'colour',
      0.35,
      `A darker ${layer.noun} open over a lighter ${top.noun} makes a slimming vertical column`,
    )
  if (day.style.evening) {
    const mean = pieces.reduce((sum, p) => sum + p.value, 0) / pieces.length
    if (mean <= 0.35) add('colour', 0.35, 'A deep, dark palette for the evening')
    else if (mean >= 0.7) add('colour', -0.2, 'Very light for a night out')
  }
  const toned = pieces.filter((p) => p.tone !== 'neutral')
  if (toned.length >= 2 && toned.every((p) => p.tone === 'warm'))
    add('colour', 0.15, 'A warm, earthy palette')
  if (bottom.family === 'black' && shoes.family === 'brown')
    add('colour', -0.3, `Brown ${shoes.noun} under black ${bottom.noun} break the line`)
}

function scorePattern(look: Look, add: Add) {
  const { layer, top, bottom } = look
  const worn = layer ? [layer, top, bottom] : [top, bottom]
  const patterned = worn.filter((p) => p.patterned)
  const [first, second] = patterned
  if (first && second)
    add('pattern', -1.1, `${cap(piece(first))} and ${piece(second)} are both patterned and compete`)
  for (const p of layer ? [layer, top] : [top]) {
    if (p.stripes === 'vertical')
      add('pattern', 0.35, `Vertical stripes on ${piece(p)} lengthen the torso`)
  }
  if (top.stripes === 'horizontal') {
    if (layer)
      add('pattern', 0.1, 'Horizontal stripes show only at the chest, under the open layer')
    else add('pattern', -0.4, `Horizontal stripes across ${piece(top)} widen the midsection`)
  }
  if (bottom.patterned) add('pattern', -0.25, `Patterned ${bottom.noun} draw the eye down`)
  const textured = worn.find((p) => p.textured)
  if (patterned.length === 0 && textured)
    add('pattern', 0.2, `${cap(piece(textured))} adds texture without a print`)
  else if (patterned.length === 0) add('pattern', 0.1, 'All solid: clean and calm')
  else if (first && patterned.length === 1)
    add('pattern', 0.15, `One pattern, on ${piece(first)}, against solids`)
}

function scoreNeckline({ layer, top }: Look, add: Add) {
  switch (top.neckline) {
    case 'camp-collar':
      return add(
        'neckline',
        0.45,
        `The camp collar of ${piece(top)} opens across the collarbones and widens the chest`,
      )
    case 'open-collar':
      return add('neckline', 0.4, `The open collar of ${piece(top)} widens the neckline`)
    case 'collar':
      return add('neckline', 0.35, `The collar of ${piece(top)} stands up and frames the shoulders`)
    case 'v-neck':
      return add('neckline', 0.4, 'The V-neck lengthens the torso and opens the chest')
    case 'henley':
      return add('neckline', 0.35, 'The henley placket draws a vertical line down the chest')
    case 'zip':
      return add('neckline', 0.35, 'The zip collar frames the face; wear it half open for a V')
    case 'band':
      return add('neckline', 0.2, 'The band collar keeps a clean vertical line')
    default:
      return layer
        ? add('neckline', 0.15, `The crew neck is a clean base under ${piece(layer)}`)
        : add('neckline', -0.3, 'A plain crew neck on its own does little for the shoulders')
  }
}

function scoreFootwear({ bottom, shoes }: Look, add: Add) {
  const pairing = shoePairing(shoes, bottom)
  if (pairing) add('footwear', pairing.score, pairing.text)
  else add('footwear', 0, `${cap(piece(shoes))} with ${piece(bottom)}`)
}

function scoreFormality(look: Look, day: Day, add: Add) {
  const pieces = corePieces(look)
  const sorted = [...pieces].sort((a, b) => a.formality - b.formality)
  const low = sorted[0]
  const high = sorted.at(-1)
  if (!low || !high) return
  const spread = high.formality - low.formality
  if (spread <= 1) add('formality', 0.25, 'Every piece sits at the same dress level')
  else if (spread > 1.75)
    add(
      'formality',
      -0.35 * (spread - 1.75),
      `${cap(piece(low))} is much more casual than ${piece(high)}`,
    )
  const mean = pieces.reduce((sum, p) => sum + p.formality, 0) / pieces.length
  const gap = mean - day.style.formality
  if (Math.abs(gap) > 0.5)
    add(
      'formality',
      -0.6 * (Math.abs(gap) - 0.5),
      `A notch ${gap > 0 ? 'too dressy' : 'too casual'} for ${day.phrase}`,
    )
  else add('formality', 0.2, `The right dress level for ${day.phrase}`)
}

function scoreOccasion(look: Look, day: Day, env: Env, add: Add) {
  const pieces = corePieces(look)
  const wanted = env.dayOccasions[day.type]
  const tagged = pieces.filter((p) => p.item.occasionIds.length > 0)
  const matching = tagged.filter((p) => p.item.occasionIds.some((id) => wanted.has(id)))
  if (tagged.length > 0) {
    const names = [
      ...new Set(
        matching.flatMap((p) =>
          p.item.occasionIds.filter((id) => wanted.has(id)).map((id) => env.occasionNames.get(id)),
        ),
      ),
    ]
      .filter((name): name is string => Boolean(name))
      .slice(0, 2)
    const share = matching.length / tagged.length
    add(
      'occasion',
      share * 0.8 - (tagged.length - matching.length) * 0.1,
      matching.length === 0
        ? `None of the pieces are tagged for ${day.phrase}`
        : `${matching.length === tagged.length ? 'Every tagged piece suits' : `${matching.length} of ${tagged.length} tagged pieces suit`} ${list(names)}`,
    )
  }
  const gym = pieces.filter((p) => env.fitnessOnly.has(p.item.id))
  for (const p of gym)
    add(
      'occasion',
      -0.3,
      `${cap(piece(p))} is tagged for the gym; it works off duty on a street day`,
    )
  const vibe = pieces.map((p) => ({ p, v: day.style.vibe(p) }))
  const mean = vibe.reduce((sum, entry) => sum + entry.v, 0) / vibe.length
  const leaders = vibe
    .filter((entry) => entry.v >= 0.55)
    .sort((a, b) => b.v - a.v)
    .slice(0, 2)
    .map((entry) => piece(entry.p))
  add(
    'occasion',
    (mean - 0.45) * 1.4,
    leaders.length > 0
      ? `${cap(list(leaders))} set the ${day.style.mood} mood`
      : `Quiet for ${day.phrase}`,
  )
}

function scoreSeason(look: Look, day: Day, env: Env, add: Add) {
  const pieces = corePieces(look)
  const label = env.weather
    ? `${env.weather} weather`
    : day.blend
      ? `${day.season} (${day.blend} next door)`
      : day.season
  let blended = 0
  for (const p of pieces) {
    if (seasonFit(p.item, day) !== 'blend' || !day.blend) continue
    blended++
    add(
      'season',
      -0.35,
      `${cap(piece(p))} is ${day.blend === 'autumn' ? 'an' : 'a'} ${day.blend} piece; fine this close to ${day.season}`,
    )
  }
  if (blended === 0) add('season', 0.3, `Every piece suits ${label}`)

  // Comfort: the cloth has to suit the heat or the cold.
  const season = env.weather ? (WEATHER_SEASONS[env.weather] ?? day.season) : day.season
  const { layer, top, bottom } = look
  const worn = layer ? [layer, top, bottom] : [top, bottom]
  if (season === 'summer' || season === 'monsoon') {
    const breath = worn.reduce((sum, p) => sum + breathOf(p), 0) / worn.length
    const airy = [...new Set(worn.filter((p) => breathOf(p) >= 0.7).map(clothNoun))]
    if (breath >= 0.65 && airy.length > 0)
      add(
        'season',
        0.45,
        `${cap(list(airy))} ${airy.length === 1 ? 'breathes' : 'breathe'} in the ${season} heat`,
      )
    else if (breath <= 0.42) add('season', -0.5, `Heavy fabrics for the ${season} heat`)
    if (season === 'monsoon' && bottom.value >= 0.85)
      add('season', -0.35, `Light ${bottom.noun} pick up monsoon splashes`)
  }
  if (season === 'winter') {
    const warmest = [layer, top]
      .filter((p) => p !== undefined)
      .sort((a, b) => b.warmth - a.warmth)[0]
    if (warmest && warmest.warmth >= 0.6)
      add('season', 0.4, `${cap(piece(warmest))} keeps winter evenings warm`)
    else if (!layer)
      add('season', -0.45, `Only a light ${top.noun} for winter: carry a layer for the evening`)
  }

  if (env.weather) {
    const weather = env.weather
    const tagged = pieces.filter((p) => p.item.weather.includes(weather)).length
    if (tagged > 0)
      add('season', 0.1 * tagged, `${tagged} pieces are tagged for ${weather} weather`)
  }
}

function scoreCategory(look: Look, day: Day, add: Add) {
  const { layer, top, bottom, shoes } = look
  const parts = `${top.noun}, ${bottom.noun} and ${shoes.noun}`
  if (layer && layer.slot === 'top')
    add('category', 0.25, `An open ${layer.noun} over a ${parts}: an easy resort layer`)
  else if (layer) {
    const cool = day.season === 'winter' || day.season === 'autumn' || day.season === 'spring'
    add(
      'category',
      cool ? 0.3 : 0,
      `${cap(layer.noun)} over a ${parts}${cool ? ', layered for the season' : ''}`,
    )
  } else add('category', 0, cap(`A ${parts}`))
}

function scoreBrand(look: Look, day: Day, env: Env, add: Add) {
  const pieces = corePieces(look)
  const keywords = day.style.evening
    ? ['party', 'night', 'evening']
    : day.type === 'street'
      ? ['street', 'informal', 'outdoor', 'casual']
      : ['casual', 'informal', 'basics', 'everyday', 'travel']
  for (const p of pieces) {
    const brand = p.item.brandId ? env.brands.get(p.item.brandId) : undefined
    if (!brand) continue
    const strength = brand.knownFor.find((entry) => {
      const text = `${entry.segment} ${entry.specialty ?? ''}`.toLowerCase()
      return (
        keywords.some((word) => text.includes(word)) ||
        (p.slot === 'shoes' && text.includes('footwear'))
      )
    })
    if (strength)
      add(
        'brand',
        0.15,
        `${brand.name} is known for ${strength.segment.toLowerCase()}${strength.specialty ? ` (${strength.specialty.toLowerCase()})` : ''}`,
      )
  }
  if (day.style.evening) {
    const premium = pieces.filter((p) => p.item.tier === 'premium').length
    const plain = pieces.filter((p) => p.item.tier === 'plain').length
    if (premium > 0) add('brand', 0.15 * premium, 'Premium pieces for the weekend')
    if (plain > 0) add('brand', -0.1 * plain, 'Basics are better kept for weekdays')
  }
  const names = [
    ...new Set(
      pieces.flatMap((p) => {
        const brand = p.item.brandId ? env.brands.get(p.item.brandId) : undefined
        return brand ? [brand.name] : []
      }),
    ),
  ]
  add('brand', 0, names.length > 0 ? list(names) : 'Unbranded pieces')
}

function scoreAesthetic(look: Look, day: Day, add: Add) {
  const pieces = corePieces(look)
  const mean = pieces.reduce((sum, p) => sum + p.resort, 0) / pieces.length
  const weight = day.type === 'party' ? 0.4 : 0.8
  const resortiest = [...pieces].sort((a, b) => b.resort - a.resort)[0]
  if (mean >= 0.55 && resortiest)
    add('aesthetic', (mean - 0.4) * weight, `A relaxed resort feel, led by ${piece(resortiest)}`)
  else if (mean <= 0.3) add('aesthetic', (mean - 0.4) * weight, 'Leans city rather than resort')
  else add('aesthetic', (mean - 0.4) * weight, 'Relaxed without looking sloppy')
}

function scoreRotation(look: Look, env: Env, add: Add) {
  for (const p of corePieces(look)) {
    const item = p.item
    if (item.status === 'wishlist') continue
    const last = env.lastWorn.get(item.id)
    if (last) {
      const days = daysBetween(last, env.weekStart)
      if (days <= 2) add('rotation', -0.5, `${cap(piece(p))} was worn just before the week`)
      else if (days <= 6) add('rotation', -0.2, `${cap(piece(p))} was worn last week`)
      else if (days >= 21) add('rotation', 0.2, `${cap(piece(p))} hasn't been out in ${days} days`)
    } else if (env.newArrivals.has(item.id))
      add('rotation', 0.35, `New in the closet: ${piece(p)}'s first outing`)
    else if (env.hasHistory) add('rotation', 0.2, `Gives ${piece(p)} its first wear`)
  }
  const wishlist = corePieces(look).filter((p) => p.item.status === 'wishlist').length
  if (wishlist > 0)
    add(
      'rotation',
      -0.35 * wishlist,
      `${wishlist} ${wishlist === 1 ? 'piece is' : 'pieces are'} still on the wishlist`,
    )
}

function scoreHistory(look: Look, env: Env, add: Add) {
  const pieces = corePieces(look)
  const ids = pieces.map((p) => p.item.id)
  const saved = env.ctx.outfits.find((outfit) => ids.every((id) => outfit.itemIds.includes(id)))
  if (saved) {
    const rating = saved.rating ?? 3
    add(
      'history',
      0.4 + (rating - 3) * 0.15,
      `${saved.itemIds.length === ids.length ? 'Same pieces as' : 'Part of'} your saved outfit “${saved.name ?? 'Untitled outfit'}”`,
    )
    return
  }
  let best: { a: GarmentProfile; b: GarmentProfile; weight: number } | undefined
  let total = 0
  for (let i = 0; i < pieces.length; i++) {
    for (let j = i + 1; j < pieces.length; j++) {
      const a = pieces[i]
      const b = pieces[j]
      if (!a || !b) continue
      const weight = env.affinity(a.item.id, b.item.id)
      total += weight
      if (weight > (best?.weight ?? 0)) best = { a, b, weight }
    }
  }
  if (best)
    add(
      'history',
      Math.min(total, 3) * 0.3,
      `You've put ${piece(best.a)} with ${piece(best.b)} before`,
    )
}

export type Scored = { look: Look; score: number; notes: LookReason[] }

export function scoreLook(look: Look, day: Day, env: Env, noise: number): Scored {
  const notes: LookReason[] = []
  const add: Add = (parameter, score, text) => notes.push({ parameter, score, text })
  scoreSilhouette(look, add)
  scoreProportion(look, add)
  scoreFit(look, add)
  scoreFabric(look, add)
  scoreColour(look, day, add)
  scorePattern(look, add)
  scoreNeckline(look, add)
  scoreFootwear(look, add)
  scoreFormality(look, day, add)
  scoreOccasion(look, day, env, add)
  scoreSeason(look, day, env, add)
  scoreCategory(look, day, add)
  scoreBrand(look, day, env, add)
  scoreAesthetic(look, day, add)
  scoreRotation(look, env, add)
  scoreHistory(look, env, add)
  const score = notes.reduce((sum, note) => sum + note.score, 0) + noise
  return { look, score, notes }
}

/** One reason per parameter: the strongest in the direction of that parameter's total. */
export function summarise(notes: readonly LookReason[]): LookReason[] {
  const reasons: LookReason[] = []
  for (const parameter of STYLE_PARAMETERS) {
    const own = notes.filter((note) => note.parameter === parameter)
    if (own.length === 0) continue
    const total = own.reduce((sum, note) => sum + note.score, 0)
    const pick =
      total < -0.05
        ? own.reduce((worst, note) => (note.score < worst.score ? note : worst))
        : own.reduce((best, note) => (note.score > best.score ? note : best))
    reasons.push({ parameter, score: Math.round(total * 100) / 100, text: pick.text })
  }
  return reasons
}
