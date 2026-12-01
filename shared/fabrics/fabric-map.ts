/**
 * The fabric map: which textiles go together on top and below, and which layers sit over which
 * tops, as a stylist would pair them for the owner's build.
 *
 * The brief behind it (see stylist/scoring.ts): a rectangle frame with some softness at the
 * midsection that wants broader-looking shoulders, a cleaner chest, a narrower-looking waist and
 * longer legs, in relaxed resort comfort. In cloth terms:
 *   - On top, cloth with body and surface interest (Oxford, piqué, seersucker, open knit,
 *     textured weaves, linen) stands off the body, holds the shoulder line and hides softness.
 *     Thin, slick or clingy cloth (rib, dry-fit, fluid viscose, satin) follows every contour.
 *   - Below, smooth matte cloth that hangs straight (wool suiting, rigid denim, chino twill)
 *     makes one long leg line. Bulky, shiny or clingy cloth (canvas cargos, fleece, track
 *     fabric, satin) shortens and widens it.
 *   - Together: texture and visual weight up top and smoothness below, so the eye goes to the
 *     shoulders; one shiny piece at most; both halves from the same climate; and both cloths
 *     share a dress code (no shirting with track pants).
 *   - A layer is the structure, so it should be crisper or heavier than what's under it.
 */
import type { FabricProfile } from './read-fabric.ts'
import type { BodyEffect, FabricWeight, Textile, TextileTraits } from './taxonomy.ts'
import { TEXTILE_TRAITS, TEXTILES } from './taxonomy.ts'

// ---------------------------------------------------------------------------------------------
// The pairing map

export type FabricTier = 'classic' | 'good' | 'fine' | 'clash' | 'avoid'

export const FABRIC_TIER_SCORES: Record<FabricTier, number> = {
  classic: 0.3,
  good: 0.15,
  fine: 0,
  clash: -0.4,
  avoid: -0.8,
}

export type FabricMatch = { tier: FabricTier; score: number; text: string }

type PairRule = readonly [
  upper: readonly Textile[],
  lower: readonly Textile[],
  tier: FabricTier,
  text: string,
]

const SUMMER_CLOTH: readonly Textile[] = ['linen', 'seersucker', 'open-knit', 'fluid']
const SHIRTING: readonly Textile[] = [
  'poplin',
  'oxford',
  'dobby',
  'fluid',
  'satin',
  'linen',
  'seersucker',
  'pique',
  'fine-knit',
  'open-knit',
]
const SPORT_BOTTOMS: readonly Textile[] = ['performance', 'fleece']

/**
 * Top against bottoms, as a stylist would pair them for the owner. The first matching rule
 * wins, so specific pairings come before general ones. Pairs that aren't listed are judged on
 * dress code, climate and shine (see `harmony`).
 */
// prettier-ignore
const UPPER_LOWER: readonly PairRule[] = [
  // Shirting
  [['oxford'], ['twill'], 'classic', 'Oxford cloth and chino twill: the smart-casual classic'],
  [['oxford'], ['denim'], 'classic', 'An Oxford over denim: crisp on top, rugged below'],
  [['oxford'], ['corduroy'], 'classic', 'Oxford cloth and corduroy: textured and collegiate'],
  [['oxford'], ['suiting'], 'good', 'An Oxford with wool trousers: relaxed tailoring'],
  [['oxford'], ['linen'], 'good', 'An Oxford over linen: structure on top, ease below'],
  [['oxford'], ['canvas'], 'good', 'An Oxford with cargos: preppy meets utility'],
  [['poplin'], ['twill'], 'classic', 'Poplin and chino twill: crisp and clean'],
  [['poplin'], ['suiting'], 'classic', 'A crisp poplin shirt with wool trousers: sharp for the evening'],
  [['poplin'], ['denim'], 'good', 'A crisp shirt smartens denim'],
  [['poplin'], ['linen'], 'good', 'Cotton poplin over linen: crisp on top, airy below'],
  [['dobby'], ['suiting'], 'classic', 'A textured shirt over smooth wool trousers: depth on top, a clean line below'],
  [['dobby'], ['twill'], 'classic', 'A textured weave over smooth chino twill keeps the eye up top'],
  [['dobby'], ['denim'], 'good', 'A textured shirt with denim: easy evening texture'],
  [['dobby'], ['linen'], 'good', 'A textured shirt with linen: a relaxed resort evening'],
  [['fluid'], ['suiting'], 'classic', 'A fluid shirt over wool trousers: the evening drape'],
  [['fluid'], ['twill'], 'good', 'A fluid shirt with chino twill: soft over crisp'],
  [['fluid'], ['denim'], 'good', 'A fluid shirt against denim: soft over sturdy'],
  [['fluid'], ['linen'], 'good', 'Viscose and linen: a breezy resort pairing'],
  [['satin'], ['satin', 'leather'], 'avoid', 'Shine on shine: one glossy piece is enough'],
  [['satin'], ['suiting'], 'classic', 'Satin over matte wool keeps the shine up top, where it belongs'],
  [['satin'], ['denim'], 'good', 'Satin with dark denim: shine against matte for a party'],
  [['satin'], ['twill'], 'good', 'Satin over matte chino twill: a dressed-up evening'],
  [['satin'], ['linen'], 'clash', 'Satin and linen: evening sheen against a daytime cloth'],
  [['satin'], ['performance', 'fleece', 'jersey'], 'avoid', 'Satin with sportswear'],
  // Resort cloth
  [['linen'], ['linen'], 'classic', 'Linen on linen: the easy resort uniform'],
  [['linen'], ['twill'], 'classic', 'A linen top over chino twill: relaxed but put together'],
  [['linen'], ['denim'], 'good', 'Linen over denim: airy on top, sturdy below'],
  [['linen'], ['seersucker'], 'good', 'Linen and seersucker: two summer cloths'],
  [['linen'], ['suiting'], 'fine', 'Linen with wool trousers works only in a light tropical wool'],
  [['seersucker'], ['linen'], 'classic', 'Seersucker and linen: two breathable summer cloths'],
  [['seersucker'], ['twill'], 'good', 'Seersucker with chino twill: preppy summer'],
  [['seersucker'], ['denim'], 'good', 'The pucker of seersucker lifts plain denim'],
  [['seersucker'], ['suiting'], 'clash', 'Seersucker is too casual for wool trousers'],
  [['open-knit'], ['linen'], 'classic', 'Open knit with linen: the resort pairing'],
  [['open-knit'], ['twill', 'denim'], 'good', 'Open knit over a smooth bottom-weight keeps the texture where it flatters'],
  [['open-knit'], ['suiting'], 'good', 'An open knit with wool trousers: a relaxed evening'],
  [['open-knit'], ['seersucker'], 'good', 'Open knit and seersucker: airy summer textures'],
  [SUMMER_CLOTH, ['corduroy', 'flannel'], 'clash', 'A summer cloth on top and a winter one below'],
  [SUMMER_CLOTH, ['fleece'], 'clash', 'Summer cloth over fleece: two different climates'],
  // Workwear and cold-weather cloth
  [['flannel'], ['denim'], 'classic', 'Flannel and denim: the workwear classic'],
  [['flannel'], ['corduroy', 'twill', 'canvas'], 'good', 'Brushed flannel with a sturdy bottom-weight: cosy and rugged'],
  [['flannel'], ['linen', 'seersucker'], 'clash', 'Flannel and linen: winter on top, summer below'],
  [['denim'], ['twill'], 'classic', 'A denim shirt with chinos: the easy weekend pairing'],
  [['denim'], ['linen'], 'good', 'A denim shirt with linen: sturdy on top, airy below'],
  [['denim'], ['canvas', 'corduroy'], 'good', 'Denim with a rugged bottom-weight: proper workwear'],
  [['corduroy'], ['denim'], 'classic', 'Corduroy over denim: texture on top, smooth below'],
  [['corduroy'], ['twill'], 'good', 'Corduroy over chinos: autumn texture'],
  [['twill', 'canvas'], ['denim'], 'good', 'A twill shirt with denim: workwear done right'],
  [['twill'], ['twill'], 'fine', 'Twill on twill needs two clearly different tones'],
  [['heavy-knit'], ['denim'], 'classic', 'A chunky knit with denim: the cool-weather staple'],
  [['heavy-knit'], ['corduroy'], 'classic', 'A chunky knit with corduroy: texture for cold days'],
  [['heavy-knit'], ['twill', 'suiting', 'flannel'], 'good', 'A chunky knit over smooth trousers: texture up top, a clean line below'],
  [['heavy-knit'], ['linen', 'seersucker'], 'clash', 'A chunky knit with linen: winter on top, summer below'],
  // Knits
  [['fine-knit'], ['suiting'], 'classic', 'A fine knit over wool trousers: the date-night classic'],
  [['fine-knit'], ['twill'], 'classic', 'A fine knit with chinos: soft and polished'],
  [['fine-knit'], ['denim'], 'good', 'A fine knit with denim: polished off-duty'],
  [['fine-knit'], ['linen'], 'good', 'A fine knit with linen: resort evenings'],
  [['fine-knit'], ['corduroy', 'flannel'], 'good', 'A fine knit with soft winter trousers: autumn polish'],
  [['pique'], ['twill'], 'classic', 'A piqué polo with chino twill: smart casual done right'],
  [['pique'], ['denim'], 'good', 'A piqué polo with denim: neat and easy'],
  [['pique'], ['linen'], 'good', 'A polo with linen: resort smart'],
  [['pique'], ['suiting'], 'good', 'A polo with wool trousers: relaxed evening tailoring'],
  [['rib'], ['suiting'], 'good', 'Rib knit with wool trousers: sleek for the evening'],
  [['rib'], ['denim', 'twill'], 'good', 'A rib knit with a sturdy bottom-weight: lean and easy'],
  [['waffle'], ['denim'], 'classic', 'Waffle texture against smooth denim puts the depth up top'],
  [['waffle'], ['twill', 'canvas', 'corduroy'], 'good', 'Waffle knit with a sturdy bottom-weight: textured and easy'],
  [['waffle'], ['fleece'], 'fine', 'Waffle and fleece: weekend lounge comfort'],
  [['jersey'], ['denim'], 'classic', 'A cotton tee and denim: the original casual uniform'],
  [['jersey'], ['twill'], 'good', 'A tee with chinos: relaxed and clean'],
  [['jersey'], ['linen'], 'good', 'A tee with linen: easy resort comfort'],
  [['jersey'], ['canvas'], 'good', 'A tee with cargos: easy streetwear'],
  [['jersey'], ['corduroy'], 'good', 'A tee with corduroy: relaxed texture'],
  [['jersey'], ['fleece'], 'fine', 'A tee with joggers: off-duty comfort, best kept for errands'],
  [['jersey'], ['performance'], 'fine', 'A tee with track pants: athleisure, best kept for errands'],
  [['jersey'], ['suiting'], 'fine', 'A plain tee with wool trousers is deliberately dressed down: a sharp layer finishes it'],
  [['jersey'], ['jersey'], 'fine', 'Jersey on jersey: lounge comfort'],
  // Sweats and sportswear
  [['fleece'], ['denim'], 'classic', 'A sweatshirt with denim: the street staple'],
  [['fleece'], ['canvas'], 'classic', 'A hoodie with cargos: streetwear'],
  [['fleece'], ['fleece'], 'good', 'A matching sweat set: comfort first'],
  [['fleece'], ['performance'], 'fine', 'Fleece and track pants: gym to errands'],
  [['fleece'], ['twill'], 'fine', 'A sweatshirt with chinos: dressed-down smart'],
  [['fleece'], ['suiting'], 'clash', 'A hoodie with wool trousers: two dress codes'],
  [['fleece'], ['linen', 'seersucker'], 'clash', 'Fleece over linen: two different climates'],
  [['performance'], ['performance'], 'good', 'Matching technical fabrics: built for training'],
  [['performance'], ['fleece', 'jersey'], 'fine', 'Gym top, lounge bottoms: fine for errands'],
  [['performance'], ['canvas'], 'fine', 'A tech tee with cargos: utility streetwear'],
  [['performance'], ['suiting'], 'avoid', 'Dry-fit with wool trousers: the gym against tailoring'],
  [['performance'], ['denim', 'twill', 'linen', 'corduroy'], 'clash', 'Gym fabric against everyday cloth'],
  [SHIRTING, SPORT_BOTTOMS, 'clash', 'Shirting with track fabric: two different dress codes'],
]

/**
 * A layer (jacket, overshirt, or a shirt worn open) over the top. The layer carries the
 * structure, so it should be crisper or heavier than what's under it.
 */
// prettier-ignore
const LAYER_UNDER: readonly PairRule[] = [
  [['leather'], ['jersey', 'fine-knit', 'rib', 'pique'], 'classic', 'Leather over soft jersey or knit: the evening classic'],
  [['leather'], ['oxford', 'poplin', 'dobby', 'fluid'], 'good', 'Leather over a shirt: tough against crisp'],
  [['leather'], ['satin'], 'avoid', 'Leather over satin: too much shine'],
  [['leather'], ['fleece', 'heavy-knit'], 'good', 'Leather over a sweatshirt or chunky knit: street warmth'],
  [['suede'], ['jersey', 'fine-knit', 'oxford', 'pique', 'open-knit'], 'classic', 'Suede over a soft knit or crisp shirt: rich, relaxed texture'],
  [['twill', 'canvas'], ['jersey', 'waffle', 'rib', 'pique'], 'classic', 'An overshirt over a tee: the easy structured layer'],
  [['twill', 'canvas'], ['oxford', 'poplin', 'fine-knit', 'heavy-knit'], 'good', 'An overshirt over a shirt or knit: layered texture'],
  [['twill', 'canvas'], ['fleece'], 'good', 'An overshirt over a hoodie: street layering'],
  [['denim'], ['jersey', 'fleece', 'waffle', 'oxford', 'heavy-knit', 'fine-knit'], 'classic', 'A denim jacket over a soft top: the timeless layer'],
  [['shell'], ['jersey', 'fleece', 'waffle', 'rib', 'pique'], 'classic', 'A light jacket over a soft knit: the street classic'],
  [['shell'], ['oxford', 'poplin', 'fine-knit', 'heavy-knit'], 'good', 'A light jacket over a shirt or knit: smart street'],
  [['suiting'], ['oxford', 'poplin', 'fine-knit', 'dobby'], 'classic', 'A blazer over a shirt or fine knit: tailoring kept relaxed'],
  [['suiting'], ['jersey', 'rib', 'pique', 'open-knit', 'linen'], 'good', 'A blazer over a tee or polo: smart and relaxed'],
  [['suiting'], ['fleece', 'performance'], 'clash', 'Tailoring over sportswear'],
  [['flannel', 'corduroy'], ['jersey', 'waffle', 'rib', 'fleece'], 'classic', 'A flannel or cord overshirt over a tee: cosy texture'],
  [['heavy-knit', 'fine-knit'], ['oxford', 'poplin', 'jersey'], 'good', 'A cardigan over a shirt or tee: soft layering'],
  [['fleece'], ['jersey', 'performance', 'rib'], 'good', 'A zip hoodie over a tee: off-duty layering'],
  [['linen'], ['jersey', 'rib', 'pique', 'waffle'], 'classic', 'An open linen shirt over a tee: the resort layer'],
  [['seersucker'], ['jersey', 'rib'], 'classic', 'An open seersucker shirt over a tee: easy summer layering'],
  [['oxford', 'poplin', 'dobby', 'fluid', 'flannel', 'denim', 'corduroy'], ['jersey', 'rib', 'waffle'], 'good', 'An open shirt over a tee frames the chest'],
  [['satin'], ['jersey', 'rib'], 'good', 'An open satin shirt over a tee keeps the evening shine light'],
  [['linen', 'seersucker', 'poplin', 'fluid', 'satin', 'jersey', 'rib', 'open-knit'], ['fleece', 'heavy-knit', 'leather', 'suede'], 'avoid', 'A light layer over a heavier top collapses'],
  [['leather', 'suede', 'twill', 'canvas', 'denim', 'suiting', 'flannel', 'corduroy', 'linen', 'seersucker', 'poplin', 'oxford', 'dobby', 'fluid', 'satin'], ['performance'], 'clash', 'Gym fabric under a proper layer'],
]

function ruleMap(rules: readonly PairRule[]) {
  const map = new Map<string, PairRule>()
  for (const rule of rules) {
    const [uppers, lowers] = rule
    for (const upper of uppers) {
      for (const lower of lowers) {
        const key = `${upper}|${lower}`
        if (!map.has(key)) map.set(key, rule)
      }
    }
  }
  return map
}

const UPPER_LOWER_MAP = ruleMap(UPPER_LOWER)
const LAYER_UNDER_MAP = ruleMap(LAYER_UNDER)

const match = (tier: FabricTier, text: string): FabricMatch => ({
  tier,
  score: FABRIC_TIER_SCORES[tier],
  text,
})

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

const WEIGHT_RANK: Record<FabricWeight, number> = { light: 0, mid: 1, heavy: 2 }

/** Two cloths the map doesn't list: judged on dress code, climate and shine. */
function harmony(upper: TextileTraits, lower: TextileTraits): FabricMatch {
  if (Math.abs(upper.dress - lower.dress) >= 2)
    return match('clash', `${capital(upper.noun)} and ${lower.noun} follow different dress codes`)
  if (
    (upper.climate === 'hot' && lower.climate === 'cold') ||
    (upper.climate === 'cold' && lower.climate === 'hot')
  )
    return match('clash', `${capital(upper.noun)} and ${lower.noun} belong to different seasons`)
  if (upper.sheen + lower.sheen >= 3)
    return match('clash', `${capital(upper.noun)} and ${lower.noun} both shine`)
  return match('fine', `${capital(upper.noun)} and ${lower.noun} sit easily together`)
}

/** A piece the map can judge: its fabric and the lightness of its main colour. */
export type FabricPiece = { fabric?: FabricProfile; value: number }

/** How the cloth of a top (or an outer layer) goes with the cloth of the bottoms. */
export function fabricPairing(upper: FabricPiece, lower: FabricPiece): FabricMatch | undefined {
  const top = upper.fabric?.textile
  const bottom = lower.fabric?.textile
  if (!top || !bottom) return undefined
  if (top === 'denim' && bottom === 'denim') {
    return Math.abs(upper.value - lower.value) >= 0.3
      ? match('good', 'Denim on denim in clearly different washes')
      : match('clash', 'Denim on denim in near-matching washes reads like a uniform')
  }
  const rule = UPPER_LOWER_MAP.get(`${top}|${bottom}`)
  if (rule) return match(rule[2], rule[3])
  return harmony(TEXTILE_TRAITS[top], TEXTILE_TRAITS[bottom])
}

/** How the cloth of a layer goes over the cloth of the top under it. */
export function layerPairing(layer: FabricPiece, under: FabricPiece): FabricMatch | undefined {
  const outer = layer.fabric?.textile
  const inner = under.fabric?.textile
  if (!outer || !inner) return undefined
  if (outer === 'denim' && inner === 'denim') {
    return Math.abs(layer.value - under.value) >= 0.3
      ? match('good', 'A denim layer over a clearly different wash')
      : match('clash', 'Denim over near-matching denim reads like a uniform')
  }
  const rule = LAYER_UNDER_MAP.get(`${outer}|${inner}`)
  if (rule) return match(rule[2], rule[3])
  const over = TEXTILE_TRAITS[outer]
  const below = TEXTILE_TRAITS[inner]
  if (
    (over.climate === 'cold' && below.climate === 'hot') ||
    (over.climate === 'hot' && below.climate === 'cold')
  )
    return match(
      'fine',
      `${capital(over.noun)} over ${below.noun} mixes seasons: fine for a cool evening`,
    )
  const firmer =
    over.structure + WEIGHT_RANK[over.weight] - (below.structure + WEIGHT_RANK[below.weight])
  if (firmer >= 1)
    return match(
      'good',
      `${capital(over.noun)} over ${below.noun}: the layer carries the structure`,
    )
  if (firmer <= -2)
    return match('clash', `${capital(over.noun)} is too soft to sit over ${below.noun}`)
  return harmony(over, below)
}

/** The body effect of a piece's cloth, worn on top or below. */
export function bodyEffect(
  fabric: FabricProfile | undefined,
  where: 'upper' | 'lower',
): BodyEffect | undefined {
  if (!fabric) return undefined
  const traits = TEXTILE_TRAITS[fabric.textile]
  const effect = where === 'upper' ? traits.upper : traits.lower
  if (!effect) return undefined
  // Stretch in a knit top makes it hug the chest and waist; elsewhere it's just comfort.
  if (where === 'lower' && fabric.blend === 'stretch' && fabric.textile === 'denim')
    return { score: 0.2, text: 'Stretch denim keeps a straight line and moves with you' }
  if (where === 'upper' && fabric.blend === 'stretch' && traits.kind === 'knit')
    return {
      score: effect.score - 0.15,
      text: `${capital(traits.noun)} with stretch hugs the chest and waist`,
    }
  return effect
}

export type FabricPartners = { classic: Textile[]; good: Textile[]; avoid: Textile[] }

/**
 * The textiles that go with one textile, by tier, read straight off the map. `role` is how the
 * piece is worn: a top looks for bottoms, bottoms for tops, a layer for what goes under it.
 */
export function fabricPartners(textile: Textile, role: 'top' | 'bottom' | 'layer'): FabricPartners {
  const partners: FabricPartners = { classic: [], good: [], avoid: [] }
  const map = role === 'layer' ? LAYER_UNDER_MAP : UPPER_LOWER_MAP
  for (const other of TEXTILES) {
    const key = role === 'bottom' ? `${other}|${textile}` : `${textile}|${other}`
    const rule = map.get(key)
    if (!rule) continue
    const tier = rule[2]
    if (tier === 'classic') partners.classic.push(other)
    else if (tier === 'good') partners.good.push(other)
    else if (tier === 'clash' || tier === 'avoid') partners.avoid.push(other)
  }
  return partners
}
