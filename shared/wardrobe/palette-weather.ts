/**
 * Colour combinations as worn in the weather. The palettes (colour-palettes.ts) are curated per
 * occasion and most carry a layer; rather than store a version per season, each is adapted to the
 * weather picked on the Colours view (which starts on the current season's: summer hot, monsoon
 * rainy, winter cold, spring and autumn mild):
 *
 * - Hot: light layers (a shirt worn open, linen) stay, and the tailored layer a formal occasion asks
 *   for (a suit, a blazer, a Nehru jacket) stays in linen. Any other layer comes off when the
 *   palette holds without it, and the card still shows it as off in the heat, since the palette's
 *   "why" often names it. It doesn't hold, and the palette is left out, when the layer bridges a
 *   hard light–dark break at the waist (the stylist only allows one under a darker layer), carries
 *   the palette's only accent or what it's named for ("Black leather", "Olive and sand"), or
 *   keeps an evening dark enough. Cloth for the cold up top or below, and the winter and monsoon
 *   palettes, are left out too.
 * - Cold: every palette needs a layer; summer cloth (linen, seersucker), shorts (except at the gym
 *   or on a run) and sandals, and the beach, resort and monsoon palettes are left out.
 * - Rainy: suede spots in the rain, so palettes with any suede are left out, as are winter ones.
 * - Mild: everything but the winter and monsoon palettes, which are for their weather.
 */
import type { Season, Weather } from '../model/schema.ts'
import { TEXTILE_TRAITS } from '../fabrics/taxonomy.ts'
import { textileOf } from '../scores/palette-score.ts'
import { isAccent } from '../stylist/context.ts'
import { lightness } from '../stylist/garment.ts'
import type { ColourPalette, PaletteColour, PaletteOccasion } from './colour-palettes.ts'

export const SEASON_WEATHER: Record<Season, Weather> = {
  spring: 'mild',
  summer: 'hot',
  monsoon: 'rainy',
  autumn: 'mild',
  winter: 'cold',
}

export type PaletteInWeather = {
  palette: ColourPalette
  /** The layer the palette is curated with, left off on a hot day. */
  offInHeat?: PaletteColour
}

/** Occasions that only make sense in one kind of weather. */
const ONLY_IN: Partial<Record<PaletteOccasion, readonly Weather[]>> = {
  Winter: ['cold'],
  Monsoon: ['rainy'],
  Beach: ['hot', 'mild'],
  Resort: ['hot', 'mild'],
}

const FORMAL = new Set<PaletteOccasion>([
  'Office',
  'Conference',
  'Interview',
  'Semi-formal',
  'Wedding',
  'Engagement',
  'Festive',
])
const EVENING = new Set<PaletteOccasion>(['Date night', 'Evening', 'Party'])
// Shorts stay in the gym and on a run whatever the weather; the layer is for the way there.
const SPORT = new Set<PaletteOccasion>(['Gym', 'Running'])

const TAILORED = /suit|blazer|nehru|bandhgala/i
const WINTER_CLOTH = /\b(velvet|wool|flannel|tweed|corduroy)\b/i
const SUMMER_ONLY = /shorts|bermuda|swim|sandal|slides|flip-flop/i

const L = (colour: PaletteColour) => lightness(colour.hex) ?? 0.5

const climateOf = (colour: PaletteColour) => {
  const textile = textileOf(colour)
  return textile ? TEXTILE_TRAITS[textile].climate : 'any'
}

// Silk and viscose count as hot-weather cloth too, but a silk-blend kurta under a velvet Nehru
// jacket is a winter wedding classic, so only these keep a palette out of the cold.
const summerCloth = (colour: PaletteColour) => {
  const textile = textileOf(colour)
  return textile === 'linen' || textile === 'seersucker'
}

/** A shirt worn open (not an overshirt) or a layer in summer cloth: light enough for the heat. */
const lightLayer = (layer: PaletteColour) =>
  climateOf(layer) === 'hot' || (/\bshirt\b/i.test(layer.name) && /open/i.test(layer.name))

const words = (text: string) => new Set(text.toLowerCase().match(/[a-z]{3,}/g) ?? [])

/** The same piece in linen: "Navy suit jacket, in linen", "Black linen Nehru jacket". */
function inLinen(colour: PaletteColour): PaletteColour {
  if (/linen/i.test(colour.name)) return colour
  const name = WINTER_CLOTH.test(colour.name)
    ? colour.name.replace(WINTER_CLOTH, 'linen')
    : `${colour.name}, in linen`
  return { ...colour, name }
}

/** Whether the palette is lost without its layer, so it can't simply come off. */
function needsLayer(palette: ColourPalette, layer: PaletteColour) {
  const { upper, lower, footwear } = palette.colours
  if (Math.abs(L(upper) - L(lower)) >= 0.55) return true
  const rest = [upper, lower, footwear]
  if (isAccent(layer.family, 'outerwear') && !rest.some((colour) => colour.family === layer.family))
    return true
  const elsewhere = new Set(rest.flatMap((colour) => [...words(colour.name)]))
  const ownWords = [...words(layer.name)].filter((word) => !elsewhere.has(word))
  const named = words(palette.name)
  if (ownWords.some((word) => named.has(word))) return true
  return EVENING.has(palette.occasion) && (L(upper) + L(lower) + L(footwear)) / 3 > 0.6
}

function inHeat(palette: ColourPalette): PaletteInWeather | undefined {
  const { outerwear, upper, lower, footwear } = palette.colours
  if ([upper, lower].some((colour) => climateOf(colour) === 'cold')) return undefined
  if (!outerwear || lightLayer(outerwear)) return { palette }
  if (FORMAL.has(palette.occasion) && TAILORED.test(outerwear.name))
    return {
      palette: {
        ...palette,
        colours: {
          ...palette.colours,
          outerwear: inLinen(outerwear),
          lower: /suit/i.test(lower.name) ? inLinen(lower) : lower,
        },
      },
    }
  if (needsLayer(palette, outerwear)) return undefined
  return { palette: { ...palette, colours: { upper, lower, footwear } }, offInHeat: outerwear }
}

/** The palette as worn in the weather, or none when it doesn't suit it. */
export function paletteInWeather(
  palette: ColourPalette,
  weather: Weather,
): PaletteInWeather | undefined {
  const only = ONLY_IN[palette.occasion]
  if (only && !only.includes(weather)) return undefined
  const { outerwear, upper, lower, footwear } = palette.colours
  switch (weather) {
    case 'hot':
      return inHeat(palette)
    case 'cold':
      if (!outerwear) return undefined
      if ([upper, lower].some(summerCloth)) return undefined
      if (
        !SPORT.has(palette.occasion) &&
        [upper, lower, footwear].some((colour) => SUMMER_ONLY.test(colour.name))
      )
        return undefined
      return { palette }
    case 'rainy':
      return Object.values(palette.colours).some((colour) => /suede/i.test(colour.name))
        ? undefined
        : { palette }
    case 'mild':
      return { palette }
  }
}
