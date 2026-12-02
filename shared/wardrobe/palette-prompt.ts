/**
 * A ChatGPT image prompt for one colour combination, worn by the owner as he is now: the body is
 * described from My profile (height, weight, body fat, the shape worked out from the girths and
 * the girths themselves) so the picture shows what the palette does for his real build rather
 * than a model's. The fit rules are the ones he buys by and the styling brief scores on; each
 * slot says how the piece should sit, and the colours are given as exact hex codes.
 */
import type { BodyShape, BodyStats, Profile } from '../model/schema.ts'
import { bodyShape } from '../profile/shape.ts'
import { feetAndInches, waistLabel } from '../profile/sizes.ts'
import type { ColourPalette, PaletteOccasion, PaletteSlot } from './colour-palettes.ts'
import { paletteEntries } from './colour-palettes.ts'
import { STYLE_BRIEF } from './style-brief.ts'

const SETTINGS: Record<PaletteOccasion, string> = {
  Everyday: 'a quiet, tree-lined street in an Indian city in soft daylight',
  Street: 'a lively city street with cafés and murals in late-afternoon light',
  Weekend: 'a relaxed café terrace on a weekend morning',
  'Smart casual': 'a modern restaurant entrance in warm early-evening light',
  Office: 'a bright, modern office meeting room in daylight, before a team meeting',
  Interview: 'a bright, modern office reception before an interview, clean daylight',
  Beach: 'a sunny Goa beach with a beach shack and palms, late-afternoon light',
  Travel: 'an airport terminal with big windows and soft daylight, a cabin bag beside him',
  Monsoon:
    'a rain-washed Mumbai street in the monsoon, wet pavements and grey-green light, an umbrella at hand',
  Winter: 'a crisp winter morning in Delhi or the hills, low sun and bare trees',
  Trek: 'a forest trail by a waterfall in the Western Ghats, green and misty',
  Conference:
    'the foyer of a modern conference venue, a stage and screens behind, bright even light',
  'Semi-formal': 'an elegant hotel lounge in the early evening, warm light and polished stone',
  Resort: 'a beachside resort in Goa, warm sun, palms and white walls',
  'Date night': 'a candlelit rooftop restaurant at night with city lights behind',
  Evening: 'a softly lit city lounge in the evening',
  Party: 'a stylish house party at night with warm, low lighting',
  Wedding:
    'a decorated Indian wedding venue in the evening, with marigold garlands and warm fairy lights',
  Engagement:
    'an engagement ring ceremony in a banquet hall, with flowers, a decorated stage and warm lights',
  Festive:
    'a family celebration such as an anniversary dinner, in a heritage courtyard with diyas and string lights',
  Gym: 'a clean, well-lit gym with free weights and racks',
  Running: 'a seaside promenade at sunrise',
}

const SHAPES: Record<BodyShape, string> = {
  rectangle:
    'chest, waist and hips close in size, with little taper from the shoulders to the waist',
  oval: 'the waist as wide as the chest and hips or wider, fuller through the middle',
  triangle: 'hips wider than the chest, with narrower shoulders',
  'inverted-triangle': 'broad shoulders and chest over narrower hips',
  trapezoid: 'a clear V-taper from a broad chest and shoulders to a narrower waist',
}

function definition(bodyFatPct: number) {
  if (bodyFatPct >= 24) return 'soft through the middle, with little visible muscle definition'
  if (bodyFatPct >= 19) return 'a little soft at the waist, with light muscle definition'
  if (bodyFatPct >= 14) return 'fairly lean, with some muscle definition'
  return 'lean, with visible muscle definition'
}

const GIRTHS: readonly [keyof BodyStats, string][] = [
  ['shoulderIn', 'shoulders {} in across'],
  ['shouldersAroundIn', 'shoulders {} in around'],
  ['chestIn', 'chest {} in'],
  ['waistIn', 'waist {} in at the navel'],
  ['hipsIn', 'hips {} in'],
  ['armRelaxedIn', 'upper arms {} in relaxed'],
  ['thighIn', 'thighs {} in'],
]

/** The man as he is now, or nothing when the profile has no body measurements. */
function bodyLines(body: BodyStats): string[] {
  const basics = [
    body.heightCm && `height ${body.heightCm} cm (${feetAndInches(body.heightCm)})`,
    body.weightKg && `weight ${body.weightKg} kg`,
    body.bodyFatPct && `about ${Math.round(body.bodyFatPct)}% body fat`,
  ].filter(Boolean)
  const girths = GIRTHS.flatMap(([key, template]) => {
    const value = body[key]
    return value === undefined ? [] : [template.replace('{}', String(value))]
  })
  const shape = bodyShape(body)
  return [
    basics.length > 0 && `- ${capitalise(basics.join(', '))}.`,
    shape && `- Body shape: ${shape.replace('-', ' ')} (${SHAPES[shape]}).`,
    girths.length > 0 && `- Measurements: ${girths.join(', ')}.`,
    body.bodyFatPct && `- Build: ${definition(body.bodyFatPct)}.`,
  ].filter((line): line is string => typeof line === 'string')
}

const capitalise = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

/** How each piece should sit on him, from the fits he buys and the styling brief. */
function fitFor(slot: PaletteSlot, name: string, suit: boolean): string | undefined {
  const piece = name.toLowerCase()
  if (suit) {
    if (slot === 'outerwear')
      return 'single-breasted, two buttons with the top one done up, notch lapels, shoulders that sit on his own shoulder line with light structure, regular fit with room through the waist, ending at the seat'
    if (slot === 'upper')
      return piece.includes('tee')
        ? 'a plain crew-neck tee with a little ease, tucked in'
        : 'regular fit, collar open with no tie, tucked in'
    if (slot === 'lower')
      return 'straight leg, mid or high rise, hemmed with little or no break so the shoes show'
    return undefined
  }
  if (slot === 'outerwear') {
    if (piece.includes('nehru'))
      return 'sleeveless, buttoned, cut clean at the shoulder, ending just below the hip'
    if (piece.includes('bandhgala'))
      return 'buttoned to the mandarin collar, tailored at the shoulder, ending at the seat'
    if (piece.includes('coat'))
      return 'worn open, shoulders on his own shoulder line, ending mid-thigh'
    return 'worn open over the top, regular or boxy fit, shoulder seams on the shoulder, ending at the hip'
  }
  if (slot === 'upper') {
    if (piece.includes('short kurta')) return 'straight cut, ending at mid-thigh, worn untucked'
    if (piece.includes('kurta'))
      return 'straight cut with a little ease, ending just above the knee'
    if (/turtleneck|rollneck|sweater/.test(piece))
      return 'regular fit with a little ease, ending at the hip'
    return 'regular fit with a little ease, ending at the hip, worn untucked'
  }
  if (slot === 'lower') {
    if (piece.includes('pyjama')) return 'straight, ankle length, not gathered at the ankle'
    if (piece.includes('shorts')) return 'regular fit, ending just above the knee'
    if (piece.includes('joggers')) return 'straight-leg joggers with an open, uncuffed hem'
    if (piece.includes('trek pants')) return 'straight-leg trek pants, ankle length'
    return 'straight or regular leg, mid or high rise, ankle length so the shoes show'
  }
  return undefined
}

const SLOT_WORDS: Record<PaletteSlot, string> = {
  outerwear: 'Outerwear',
  upper: 'Upper',
  lower: 'Lower',
  footwear: 'Footwear',
}

export function palettePrompt(palette: ColourPalette, profile: Profile | undefined): string {
  const body = profile ? bodyLines(profile.body) : []
  const sizes = profile?.sizes
  const sizeWords = [
    sizes?.top && `size ${sizes.top} tops`,
    sizes?.waistIn && `${waistLabel(sizes.waistIn)} trousers`,
  ].filter(Boolean)
  const aims = STYLE_BRIEF.filter((area) => area.id !== 'mood').map((area) =>
    area.aim.toLowerCase(),
  )

  const lines: (string | false | undefined)[] = [
    `Create a photorealistic, full-length fashion photo of a man wearing the outfit below, to show how the "${palette.name}" colour combination looks on his build.`,
    '',
    `Occasion: ${palette.occasion}. Setting: ${SETTINGS[palette.occasion]}.`,
    '',
    body.length > 0
      ? 'The man: draw him exactly to these measurements, as he is now, not idealised, slimmer or more muscular:'
      : 'The man:',
    ...body,
    '- If a photo of him is attached, keep his face, skin tone and hair from it.',
    '',
    'Outfit (every colour exact to its hex code):',
    ...paletteEntries(palette).map(({ slot, colour }, index) => {
      const fit = fitFor(slot, colour.name, Boolean(palette.styles?.includes('suits')))
      return `${index + 1}. ${SLOT_WORDS[slot]}: ${colour.name.replace(/, open$/, '')} (${colour.hex})${fit ? `; ${fit}` : ''}.`
    }),
    !palette.colours.outerwear && 'No outer layer: it is too hot for one.',
    '',
    `Fit: ${sizeWords.length > 0 ? `he wears ${sizeWords.join(' and ')}; ` : ''}regular, straight or boxy cuts only, no skinny, slim or oversized pieces and no dropped shoulders.`,
    `Styling for his build: ${aims.join(', ')}. ${palette.why.replace(/\b[Yy]our\b/g, (word) => (word === 'Your' ? 'His' : 'his'))}.`,
    '',
    'Style: editorial menswear photography in natural light, head-to-toe framing so the shoes are visible, colours true to the hex codes, no text, watermarks or logos.',
  ]
  return lines.filter((line): line is string => typeof line === 'string').join('\n')
}
