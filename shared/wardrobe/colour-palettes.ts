/**
 * Colour combinations for the owner's build, shown in their own section on the Stylist page: one
 * colour each for outerwear (left out on days too hot for a layer), the upper and lower body and
 * footwear, as hex codes to shop or prompt with.
 *
 * Every palette must pass the rules the stylist penalises (stylist/scoring.ts), so keep them in
 * step when those change:
 *   - at most one accent colour on neutrals (blue bottoms count as denim, a neutral);
 *   - never a dark top over light bottoms (the top no more than 0.35 darker);
 *   - a hard light–dark break at the waist (0.55 or more apart) only under a darker layer that
 *     bridges it (a suit jacket, a leather jacket over a white tee);
 *   - shoes never cut the leg (less than 0.6 from the bottoms), and never brown shoes under black;
 *   - evening palettes not very light overall.
 * Everything the stylist only rewards is graded by the palette score (scores/palette-score.ts)
 * rather than required: the top a step lighter than the bottoms (tonal and all-black bases are
 * allowed, a lighter layer then brings light to the shoulders), the layer darker than the top, and
 * shoes in the trousers' tone (white sneakers under mid-tone jeans are fine, just not ideal).
 * Lightness is CIE L* scaled to 0–1, as in stylist/garment.ts.
 *
 * Each colour names a brand the owner shops (Zara, H&M, Uniqlo, Rare Rabbit, Jockey, Mango,
 * Deployed; Massimo Dutti for old-money pieces and suits, Raymond and Louis Philippe for suits,
 * Manyavar and Tasva for ethnic wear, and Decathlon, Nike, Adidas, PUMA, Gymshark and Fuaark for
 * gym, running and trail gear) that sells that kind of piece in that kind of shade: inspiration
 * for where to look, not a product. Palettes built around what the owner already has reuse the
 * exact hex of his pieces (black tees #1C1C1C, white sneakers, grey jeans, beige suede boots).
 *
 * Ethnic palettes put a kurta lighter than the pyjama under a darker Nehru jacket, with mojaris or
 * juttis in the pyjama's tone. Printed shirts are worn on their own in the heat or open over a
 * plain tee. The hex approximates the shade; check the real one in the product photos.
 */
import type { ColorFamily } from '../model/schema.ts'

export const PALETTE_SLOTS = ['outerwear', 'upper', 'lower', 'footwear'] as const
export type PaletteSlot = (typeof PALETTE_SLOTS)[number]

export type PaletteBrand =
  | 'Zara'
  | 'H&M'
  | 'Uniqlo'
  | 'Rare Rabbit'
  | 'Jockey'
  | 'Mango'
  | 'Deployed'
  | 'Massimo Dutti'
  | 'Raymond'
  | 'Louis Philippe'
  | 'Manyavar'
  | 'Tasva'
  | 'Decathlon'
  | 'Nike'
  | 'Adidas'
  | 'PUMA'
  | 'Gymshark'
  | 'Fuaark'

export type PaletteColour = {
  /** The piece in this colour: "Navy overshirt". */
  name: string
  hex: string
  family: ColorFamily
  /** Where to look for it. */
  brand: PaletteBrand
}

/** The colour stories a palette can be browsed by; a palette can tell several. */
export const PALETTE_TONES = [
  'red',
  'maroon',
  'yellow',
  'lavender',
  'pink',
  'off-white',
  'blue',
  'black',
  'olive',
  'teal',
  'coral',
  'grey',
  'earth',
] as const
export type PaletteTone = (typeof PALETTE_TONES)[number]

export const PALETTE_TONE_LABELS: Record<PaletteTone, string> = {
  red: 'Red',
  maroon: 'Maroon',
  yellow: 'Butter and mustard',
  lavender: 'Lavender',
  pink: 'Pink',
  'off-white': 'Off-white',
  blue: 'Blues',
  black: 'Blacks',
  olive: 'Olive greens',
  teal: 'Teal and emerald',
  coral: 'Peach and coral',
  grey: 'Greys',
  earth: 'Earth tones',
}

/** When a palette is worn, in the order the page lists them. */
export const PALETTE_OCCASIONS = [
  'Everyday',
  'Street',
  'Weekend',
  'Smart casual',
  'Office',
  'Conference',
  'Interview',
  'Semi-formal',
  'Resort',
  'Beach',
  'Travel',
  'Date night',
  'Evening',
  'Party',
  'Wedding',
  'Engagement',
  'Festive',
  'Monsoon',
  'Winter',
  'Gym',
  'Running',
  'Trek',
] as const
export type PaletteOccasion = (typeof PALETTE_OCCASIONS)[number]

/** The looks a palette belongs to, for the Style chips; most palettes are plain classics. */
export const PALETTE_STYLES = [
  'suits',
  'old-money',
  'streetwear',
  'prints',
  'ethnic',
  'pastels',
  'monochrome',
  'denim',
  'linen',
  'indo-western',
  'athleisure',
  'preppy',
  'sporty',
] as const
export type PaletteStyle = (typeof PALETTE_STYLES)[number]

export const PALETTE_STYLE_LABELS: Record<PaletteStyle, string> = {
  suits: 'Suits',
  'old-money': 'Old money',
  streetwear: 'Streetwear',
  prints: 'Printed shirts',
  ethnic: 'Ethnic',
  pastels: 'Pastels',
  monochrome: 'Monochrome',
  denim: 'Denim',
  linen: 'Linen',
  'indo-western': 'Indo-western',
  athleisure: 'Athleisure',
  preppy: 'Preppy',
  sporty: 'Smart sporty',
}

export type StyleNote = {
  /** What the style is, in a line. */
  meaning: string
  /** The impression it gives. */
  looks: string
  /** What it puts the weight on. */
  emphasis: string
  /** When it's ideally worn. */
  when: string
}

export const PALETTE_STYLE_NOTES: Record<PaletteStyle, StyleNote> = {
  suits: {
    meaning: 'A matching jacket and trousers in one cloth, over a shirt or a fine tee.',
    looks: 'Polished, capable and put together',
    emphasis: 'Structured shoulders and one long column of colour from collar to shoe',
    when: 'Conferences, semi-formal events, client and team meetings',
  },
  'old-money': {
    meaning: 'Quiet luxury: classic cuts in cream, navy, camel and grey, with no logos.',
    looks: 'Understated, refined and effortless',
    emphasis: 'Fine cloth (knits, Oxford, linen, suede) and soft, muted colour',
    when: 'Smart-casual dinners, weekend brunches, resort evenings',
  },
  streetwear: {
    meaning: 'Relaxed city wear: graphic tees, bombers, denim jackets and sneakers.',
    looks: 'Young, easy and confident',
    emphasis: 'One bold layer over a simple base',
    when: 'Days out with friends, cafés, concerts, travel days',
  },
  prints: {
    meaning:
      'A patterned shirt (floral, tropical, stripe or abstract), on its own or open over a plain tee.',
    looks: 'Playful, holiday-ready and a little bold',
    emphasis: 'The print as the one statement; everything else stays plain',
    when: 'Resort days, brunches, date nights, summer parties',
  },
  ethnic: {
    meaning: 'Indian occasion wear: a kurta and straight pyjama under a Nehru jacket.',
    looks: 'Festive, traditional and well turned out',
    emphasis: 'Rich colour on the jacket over a light kurta, mojaris or juttis to finish',
    when: 'Weddings, receptions, haldi, anniversaries, pujas and Diwali',
  },
  pastels: {
    meaning: 'Soft, light colour (butter, lavender, blush, sky, sage) on neutrals.',
    looks: 'Fresh, friendly and approachable',
    emphasis: 'A light top that brightens the face and lifts the shoulders',
    when: 'Daytime: brunch, summer weekends, smart-casual work, day functions',
  },
  monochrome: {
    meaning: 'Only black, grey and white, in steps from light to dark.',
    looks: 'Sharp, modern and minimal',
    emphasis: 'Shape and texture instead of colour',
    when: 'Evenings, city nights, the gym, whenever clean and simple fits',
  },
  denim: {
    meaning: 'Jeans, a denim jacket or denim shorts at the centre of the look.',
    looks: 'Casual, rugged and dependable',
    emphasis: 'The wash: light for the day, dark for the evening',
    when: 'Everyday, weekends, travel, casual Fridays',
  },
  linen: {
    meaning: 'Linen shirts, trousers or suits: light, airy and softly creased.',
    looks: 'Relaxed, breezy and Mediterranean',
    emphasis: 'Breathability and an easy drape in the heat',
    when: 'Indian summers, resorts, beach days, daytime weddings',
  },
  'indo-western': {
    meaning:
      'Indian pieces mixed with western ones: a short kurta with jeans, a Nehru jacket or bandhgala over a shirt and chinos.',
    looks: 'Rooted, modern and a little dressed up',
    emphasis: 'One Indian piece as the anchor, the rest kept simple',
    when: 'Pujas, office celebrations, family lunches, festive days that aren’t weddings',
  },
  athleisure: {
    meaning:
      'Sportswear cleaned up for the day: joggers, hoodies, packable jackets and knit sneakers.',
    looks: 'Easy, comfortable and active',
    emphasis: 'Soft, stretchy cloth in quiet colours, straight-leg joggers, nothing gym-sweaty',
    when: 'Flights and road trips, errands, coffee runs, lazy weekends',
  },
  preppy: {
    meaning:
      'Ivy League classics: Oxford shirts, varsity jackets, cable knits, chinos and boat shoes.',
    looks: 'Fresh, clean-cut and confident',
    emphasis: 'Crisp collars, navy and khaki with one bright or pastel piece',
    when: 'Brunch, college or alumni events, weekends away, smart-casual daytime',
  },
  sporty: {
    meaning: 'Polos and knit polos with chinos and clean sneakers: sport-club rather than gym.',
    looks: 'Relaxed, fit and put together',
    emphasis: 'The collar that frames the face and builds the shoulders, plain cloth below',
    when: 'Weekends, casual Fridays, golf or club days, day outings',
  },
}

export type ColourPalette = {
  id: string
  name: string
  occasion: PaletteOccasion
  tones: readonly PaletteTone[]
  styles?: readonly PaletteStyle[]
  /** Why it works on the build, in one line. */
  why: string
  /** Outerwear is left out on days too hot for a layer. */
  colours: { outerwear?: PaletteColour } & Record<Exclude<PaletteSlot, 'outerwear'>, PaletteColour>
}

/** The slots a palette fills, top to bottom, with their colours. */
export function paletteEntries(palette: ColourPalette) {
  return PALETTE_SLOTS.flatMap((slot) => {
    const colour = palette.colours[slot]
    return colour ? [{ slot, colour }] : []
  })
}

/** The specific occasion, for the card, the prompt and the score; the filter groups them. */
export const OCCASION_GROUPS = [
  'casual',
  'work',
  'night',
  'events',
  'holiday',
  'weather',
  'sport',
] as const
export type OccasionGroup = (typeof OCCASION_GROUPS)[number]

/** The occasions each group holds, for its hint. */
export const OCCASION_GROUP_HINTS: Record<OccasionGroup, string> = {
  casual: 'Everyday, weekends and the street',
  work: 'The office and team meetings, conferences, interviews, smart casual',
  night: 'Date nights, evenings out and parties',
  events: 'Semi-formal events, weddings, engagements and festive days like anniversaries',
  holiday: 'Resorts, beach days and travel days',
  weather: 'Rainy monsoon days and winter trips up north',
  sport: 'The gym, running and treks',
}

export const OCCASION_GROUP_LABELS: Record<OccasionGroup, string> = {
  casual: 'Casual',
  work: 'Work',
  night: 'Night out',
  events: 'Events',
  holiday: 'Holiday and travel',
  weather: 'Monsoon and winter',
  sport: 'Sport',
}

const GROUP_OF: Record<PaletteOccasion, OccasionGroup> = {
  Everyday: 'casual',
  Street: 'casual',
  Weekend: 'casual',
  'Smart casual': 'work',
  Office: 'work',
  Conference: 'work',
  Interview: 'work',
  'Semi-formal': 'events',
  Resort: 'holiday',
  Beach: 'holiday',
  Travel: 'holiday',
  'Date night': 'night',
  Evening: 'night',
  Party: 'night',
  Wedding: 'events',
  Engagement: 'events',
  Festive: 'events',
  Monsoon: 'weather',
  Winter: 'weather',
  Gym: 'sport',
  Running: 'sport',
  Trek: 'sport',
}

export const occasionGroup = (palette: ColourPalette) => GROUP_OF[palette.occasion]

const MONOCHROME: ReadonlySet<ColorFamily> = new Set(['black', 'grey', 'white'])

/**
 * The palette's styles: the ones it's tagged with, plus those read off its pieces, so new
 * palettes sort themselves: denim and linen by name, monochrome when every piece is black, grey
 * or white.
 */
export function paletteStyles(palette: ColourPalette): PaletteStyle[] {
  const colours = paletteEntries(palette).map((entry) => entry.colour)
  const named = (pattern: RegExp) => colours.some((colour) => pattern.test(colour.name))
  const derived: PaletteStyle[] = [
    ...(named(/denim|jeans/i) ? (['denim'] as const) : []),
    ...(named(/linen/i) ? (['linen'] as const) : []),
    ...(colours.every((colour) => MONOCHROME.has(colour.family)) ? (['monochrome'] as const) : []),
  ]
  return [...new Set([...(palette.styles ?? []), ...derived])]
}

const colour = (
  name: string,
  hex: string,
  family: ColorFamily,
  brand: PaletteBrand,
): PaletteColour => ({ name, hex, family, brand })

/** The page sorts them by score, best first. */
export const COLOUR_PALETTES: readonly ColourPalette[] = [
  {
    id: 'navy-taupe',
    name: 'Navy and taupe',
    occasion: 'Everyday',
    tones: ['blue', 'earth'],
    why: 'A navy layer open over white frames the chest; taupe runs into tan shoes for one leg line',
    colours: {
      outerwear: colour('Navy overshirt', '#1F2A44', 'navy', 'Zara'),
      upper: colour('White tee', '#F4F3EF', 'white', 'Uniqlo'),
      lower: colour('Taupe chinos', '#8E8170', 'beige', 'Zara'),
      footwear: colour('Tan suede loafers', '#8A6E55', 'brown', 'Zara'),
    },
  },
  {
    id: 'resort-sand',
    name: 'Resort sand',
    occasion: 'Resort',
    tones: ['earth', 'olive'],
    why: 'White over sand linen keeps the heat off; sand loafers carry the trousers down',
    colours: {
      outerwear: colour('Olive linen shirt, open', '#6B6A48', 'olive', 'Zara'),
      upper: colour('White tee', '#F4F3EF', 'white', 'Uniqlo'),
      lower: colour('Sand linen trousers', '#C2AE8A', 'beige', 'Mango'),
      footwear: colour('Sand suede loafers', '#B39C79', 'beige', 'Mango'),
    },
  },
  {
    id: 'night-monochrome',
    name: 'Night monochrome',
    occasion: 'Evening',
    tones: ['black', 'grey'],
    why: 'A deep, dark palette; the charcoal knit sits a step lighter than black below',
    colours: {
      outerwear: colour('Black overshirt', '#141414', 'black', 'Zara'),
      upper: colour('Charcoal knit polo', '#4A4A4D', 'grey', 'Zara'),
      lower: colour('Black wool trousers', '#151515', 'black', 'Zara'),
      footwear: colour('Black Chelsea boots', '#121212', 'black', 'Zara'),
    },
  },
  {
    id: 'olive-sand',
    name: 'Olive and sand',
    occasion: 'Weekend',
    tones: ['olive', 'earth', 'off-white'],
    why: 'An earthy, warm mix: cream up top, sand below, tan suede to finish the leg',
    colours: {
      outerwear: colour('Olive overshirt', '#5B5B3C', 'olive', 'H&M'),
      upper: colour('Cream tee', '#EFE8D8', 'cream', 'Uniqlo'),
      lower: colour('Sand chinos', '#BBA684', 'beige', 'Uniqlo'),
      footwear: colour('Tan suede sneakers', '#A88B67', 'brown', 'H&M'),
    },
  },
  {
    id: 'chocolate-ecru',
    name: 'Chocolate and ecru',
    occasion: 'Date night',
    tones: ['earth', 'off-white'],
    styles: ['old-money'],
    why: 'A warm, quiet palette: ecru knit lifts the shoulders, taupe and suede stay in one tone',
    colours: {
      outerwear: colour('Chocolate suede jacket', '#4A3426', 'brown', 'Zara'),
      upper: colour('Ecru knit polo', '#EAE3D2', 'cream', 'Zara'),
      lower: colour('Taupe pleated chinos', '#7D7468', 'beige', 'Zara'),
      footwear: colour('Taupe suede loafers', '#7A6A5A', 'brown', 'Mango'),
    },
  },
  {
    id: 'sky-charcoal',
    name: 'Sky and charcoal',
    occasion: 'Smart casual',
    tones: ['blue', 'grey'],
    styles: ['pastels'],
    why: 'One accent: a sky-blue Oxford between charcoal and grey, with charcoal suede below',
    colours: {
      outerwear: colour('Charcoal overshirt', '#3B3D42', 'grey', 'Zara'),
      upper: colour('Sky-blue Oxford shirt', '#BFD0E3', 'blue', 'Uniqlo'),
      lower: colour('Grey wool trousers', '#7F8185', 'grey', 'Mango'),
      footwear: colour('Charcoal suede derbies', '#67676B', 'grey', 'Zara'),
    },
  },
  {
    id: 'light-denim',
    name: 'Light denim',
    occasion: 'Street',
    tones: ['blue', 'olive'],
    styles: ['streetwear'],
    why: 'Light-wash jeans a step under a white tee; stone sneakers keep the ankle unbroken',
    colours: {
      outerwear: colour('Olive field jacket', '#5E5D3F', 'olive', 'H&M'),
      upper: colour('White tee', '#F4F3EF', 'white', 'Uniqlo'),
      lower: colour('Light-wash jeans', '#8FA5C0', 'blue', 'Zara'),
      footwear: colour('Stone sneakers', '#CFC8BA', 'beige', 'H&M'),
    },
  },
  {
    id: 'sage-stone',
    name: 'Sage and stone',
    occasion: 'Resort',
    tones: ['olive'],
    styles: ['pastels'],
    why: 'Sage as the one accent, open over white; stone drawstrings and espadrilles below',
    colours: {
      outerwear: colour('Sage linen shirt, open', '#8E9C80', 'green', 'Rare Rabbit'),
      upper: colour('White tee', '#F4F3EF', 'white', 'Jockey'),
      lower: colour('Stone drawstring trousers', '#BFB39B', 'beige', 'Zara'),
      footwear: colour('Stone espadrilles', '#C9BCA3', 'beige', 'Mango'),
    },
  },
  {
    id: 'rust-navy',
    name: 'Rust and navy',
    occasion: 'Weekend',
    tones: ['earth', 'blue'],
    why: 'A rust knit as the one accent over navy linen; dark brown loafers match the trousers',
    colours: {
      outerwear: colour('Chocolate overshirt', '#3E2D24', 'brown', 'Zara'),
      upper: colour('Rust knit polo', '#B5653F', 'orange', 'Zara'),
      lower: colour('Navy linen trousers', '#1F2A44', 'navy', 'Zara'),
      footwear: colour('Dark brown loafers', '#33261F', 'brown', 'Mango'),
    },
  },
  {
    id: 'navy-night',
    name: 'Navy night',
    occasion: 'Party',
    tones: ['blue', 'black'],
    why: 'Deep navy and black for the evening, a grey knit as the lighter step up top',
    colours: {
      outerwear: colour('Navy bomber', '#1C2438', 'navy', 'Zara'),
      upper: colour('Grey marl knit tee', '#5C5E63', 'grey', 'Uniqlo'),
      lower: colour('Black jeans', '#1A1A1C', 'black', 'Zara'),
      footwear: colour('Black leather sneakers', '#161616', 'black', 'H&M'),
    },
  },
  {
    id: 'red-indigo',
    name: 'Red and indigo',
    occasion: 'Weekend',
    tones: ['red', 'blue'],
    why: 'Brick red as the one accent over indigo denim; navy sneakers keep the leg dark and long',
    colours: {
      outerwear: colour('Navy overshirt', '#1B2236', 'navy', 'H&M'),
      upper: colour('Brick-red knit polo', '#C4473D', 'red', 'Zara'),
      lower: colour('Indigo jeans', '#263049', 'blue', 'Uniqlo'),
      footwear: colour('Navy canvas sneakers', '#222B40', 'navy', 'H&M'),
    },
  },
  {
    id: 'red-grey',
    name: 'Red, white and grey',
    occasion: 'Street',
    tones: ['red', 'grey', 'off-white'],
    styles: ['streetwear'],
    why: 'A red overshirt open over off-white frames the chest; grey jeans run into grey suede',
    colours: {
      outerwear: colour('Red overshirt', '#9E2B2B', 'red', 'H&M'),
      upper: colour('Off-white tee', '#F2EFE6', 'white', 'Uniqlo'),
      lower: colour('Grey jeans', '#8A8C90', 'grey', 'Zara'),
      footwear: colour('Grey suede sneakers', '#7E7F83', 'grey', 'Zara'),
    },
  },
  {
    id: 'maroon-stone',
    name: 'Maroon and stone',
    occasion: 'Weekend',
    tones: ['maroon', 'off-white', 'earth'],
    why: 'A maroon overshirt open over ecru; stone chinos run into taupe suede',
    colours: {
      outerwear: colour('Maroon overshirt', '#5C1F2B', 'red', 'Zara'),
      upper: colour('Ecru tee', '#EEE8DA', 'cream', 'Uniqlo'),
      lower: colour('Stone chinos', '#A79E8D', 'beige', 'H&M'),
      footwear: colour('Taupe suede loafers', '#9A8F7E', 'beige', 'Mango'),
    },
  },
  {
    id: 'wine-black',
    name: 'Wine and black',
    occasion: 'Date night',
    tones: ['maroon', 'black'],
    why: 'A wine knit glows against black; one dark line from the waist down',
    colours: {
      outerwear: colour('Black overshirt', '#111111', 'black', 'Zara'),
      upper: colour('Wine knit polo', '#7A2E3C', 'red', 'Zara'),
      lower: colour('Black wool trousers', '#151515', 'black', 'Mango'),
      footwear: colour('Black loafers', '#131313', 'black', 'Zara'),
    },
  },
  {
    id: 'butter-denim',
    name: 'Butter and denim',
    occasion: 'Weekend',
    tones: ['yellow', 'blue'],
    styles: ['pastels'],
    why: 'Butter yellow as the one accent, a step over light-wash denim; grey suede in its tone',
    colours: {
      outerwear: colour('Navy chore jacket', '#1F2A44', 'navy', 'H&M'),
      upper: colour('Butter-yellow tee', '#F2E2A5', 'yellow', 'Uniqlo'),
      lower: colour('Light-wash jeans', '#8FA5C0', 'blue', 'Zara'),
      footwear: colour('Light grey suede sneakers', '#A7A9AB', 'grey', 'H&M'),
    },
  },
  {
    id: 'butter-olive',
    name: 'Butter and olive',
    occasion: 'Resort',
    tones: ['yellow', 'olive', 'earth'],
    styles: ['pastels'],
    why: 'Soft butter over sand linen with olive open on top; sand suede below',
    colours: {
      outerwear: colour('Olive linen shirt, open', '#5E5D3F', 'olive', 'Zara'),
      upper: colour('Butter knit polo', '#F0DFA0', 'yellow', 'Zara'),
      lower: colour('Sand linen trousers', '#B5A27F', 'beige', 'Rare Rabbit'),
      footwear: colour('Sand suede loafers', '#A99577', 'beige', 'Mango'),
    },
  },
  {
    id: 'lavender-grey',
    name: 'Lavender and grey',
    occasion: 'Smart casual',
    tones: ['lavender', 'grey'],
    styles: ['pastels'],
    why: 'A lavender Oxford as the one accent between charcoal and mid-grey',
    colours: {
      outerwear: colour('Charcoal overshirt', '#3B3D42', 'grey', 'Zara'),
      upper: colour('Lavender Oxford shirt', '#C9BEDD', 'purple', 'Rare Rabbit'),
      lower: colour('Mid-grey trousers', '#85878B', 'grey', 'Uniqlo'),
      footwear: colour('Grey suede derbies', '#77797D', 'grey', 'Zara'),
    },
  },
  {
    id: 'lavender-denim',
    name: 'Lavender and denim',
    occasion: 'Weekend',
    tones: ['lavender', 'blue'],
    styles: ['pastels'],
    why: 'Lavender over mid-blue jeans with navy open on top; slate suede in the jeans’ tone',
    colours: {
      outerwear: colour('Navy overshirt', '#1F2A44', 'navy', 'Zara'),
      upper: colour('Lavender tee', '#BFB3D6', 'purple', 'Uniqlo'),
      lower: colour('Mid-blue jeans', '#5E7696', 'blue', 'Zara'),
      footwear: colour('Slate suede sneakers', '#6C7280', 'grey', 'H&M'),
    },
  },
  {
    id: 'pink-navy',
    name: 'Pink and navy',
    occasion: 'Smart casual',
    tones: ['pink', 'blue'],
    styles: ['old-money', 'pastels'],
    why: 'A pale pink Oxford under navy; stone chinos and sand loafers keep the leg light and long',
    colours: {
      outerwear: colour('Navy overshirt', '#1F2A44', 'navy', 'Zara'),
      upper: colour('Pale pink Oxford shirt', '#F0D3D3', 'pink', 'H&M'),
      lower: colour('Stone chinos', '#ABA08A', 'beige', 'Uniqlo'),
      footwear: colour('Sand suede loafers', '#A8977C', 'beige', 'Mango'),
    },
  },
  {
    id: 'rose-black',
    name: 'Dusty rose and black',
    occasion: 'Date night',
    tones: ['pink', 'black'],
    why: 'Dusty rose as the one soft accent in a dark evening palette',
    colours: {
      outerwear: colour('Black overshirt', '#121212', 'black', 'Zara'),
      upper: colour('Dusty-rose linen shirt', '#A86F75', 'pink', 'Mango'),
      lower: colour('Black jeans', '#1A1A1C', 'black', 'Zara'),
      footwear: colour('Black Chelsea boots', '#121212', 'black', 'Zara'),
    },
  },
  {
    id: 'offwhite-olive',
    name: 'Off-white and olive',
    occasion: 'Resort',
    tones: ['off-white', 'olive', 'earth'],
    why: 'Off-white over olive drawstrings with tobacco linen open on top; tan suede in their tone',
    colours: {
      outerwear: colour('Tobacco linen shirt, open', '#6E5A44', 'brown', 'Rare Rabbit'),
      upper: colour('Off-white tee', '#F1EDE2', 'white', 'Uniqlo'),
      lower: colour('Olive drawstring trousers', '#6B6A4A', 'olive', 'H&M'),
      footwear: colour('Tan suede loafers', '#74624E', 'brown', 'Mango'),
    },
  },
  {
    id: 'offwhite-black',
    name: 'Off-white and black',
    occasion: 'Street',
    tones: ['off-white', 'black', 'grey'],
    styles: ['streetwear'],
    why: 'Black open over off-white builds a strong column; ash jeans and suede keep one leg line',
    colours: {
      outerwear: colour('Black bomber', '#141414', 'black', 'H&M'),
      upper: colour('Off-white tee', '#F2EFE6', 'white', 'Uniqlo'),
      lower: colour('Ash-grey jeans', '#8C8C8C', 'grey', 'Zara'),
      footwear: colour('Ash suede sneakers', '#7F7F7F', 'grey', 'Zara'),
    },
  },
  {
    id: 'blues',
    name: 'Shades of blue',
    occasion: 'Everyday',
    tones: ['blue'],
    styles: ['pastels'],
    why: 'Navy, sky and mid-blue denim in steps from the shoulders down; slate suede below',
    colours: {
      outerwear: colour('Navy overshirt', '#1F2A44', 'navy', 'Zara'),
      upper: colour('Sky-blue Oxford shirt', '#BCD0E6', 'blue', 'Uniqlo'),
      lower: colour('Mid-blue jeans', '#5E7696', 'blue', 'Zara'),
      footwear: colour('Slate suede sneakers', '#6A6E75', 'grey', 'H&M'),
    },
  },
  {
    id: 'powder-taupe',
    name: 'Powder blue and taupe',
    occasion: 'Resort',
    tones: ['blue', 'earth'],
    styles: ['pastels'],
    why: 'Powder-blue linen as the one cool accent over warm taupe; taupe suede below',
    colours: {
      outerwear: colour('Navy linen overshirt', '#1F2A44', 'navy', 'Zara'),
      upper: colour('Powder-blue linen shirt', '#A9BFD6', 'blue', 'Rare Rabbit'),
      lower: colour('Taupe linen trousers', '#8E8170', 'beige', 'Mango'),
      footwear: colour('Taupe suede loafers', '#85786A', 'beige', 'Mango'),
    },
  },
  {
    id: 'black-leather',
    name: 'Black leather',
    occasion: 'Street',
    tones: ['black', 'grey'],
    styles: ['streetwear'],
    why: 'A black leather jacket builds the shoulder line; ash grey as the lighter step up top',
    colours: {
      outerwear: colour('Black leather jacket', '#121212', 'black', 'Zara'),
      upper: colour('Ash-grey tee', '#707072', 'grey', 'Jockey'),
      lower: colour('Black jeans', '#1E1E20', 'black', 'H&M'),
      footwear: colour('Black Chelsea boots', '#111111', 'black', 'Zara'),
    },
  },
  {
    id: 'charcoal-black',
    name: 'Charcoal and black',
    occasion: 'Evening',
    tones: ['black', 'grey'],
    why: 'Shades of black: a grey merino polo between a black jacket and charcoal wool',
    colours: {
      outerwear: colour('Black jacket', '#121212', 'black', 'Mango'),
      upper: colour('Mid-grey merino polo', '#77797D', 'grey', 'Uniqlo'),
      lower: colour('Charcoal wool trousers', '#36383C', 'grey', 'Zara'),
      footwear: colour('Black loafers', '#141414', 'black', 'Zara'),
    },
  },
  {
    id: 'olive-shades',
    name: 'Shades of olive',
    occasion: 'Weekend',
    tones: ['olive'],
    why: 'Pale olive up top, deeper olive below, the darkest open over it; tobacco suede to finish',
    colours: {
      outerwear: colour('Dark olive overshirt', '#3F4130', 'olive', 'Zara'),
      upper: colour('Pale olive tee', '#A4A58A', 'olive', 'Uniqlo'),
      lower: colour('Olive chinos', '#6B6A4A', 'olive', 'H&M'),
      footwear: colour('Tobacco suede loafers', '#6E5A44', 'brown', 'Mango'),
    },
  },
  {
    id: 'olive-black',
    name: 'Olive and black',
    occasion: 'Date night',
    tones: ['olive', 'black'],
    why: 'Deep olive as the lighter step in an all-dark evening palette',
    colours: {
      outerwear: colour('Black overshirt', '#121212', 'black', 'Zara'),
      upper: colour('Deep-olive Supima tee', '#4E5038', 'olive', 'Jockey'),
      lower: colour('Black trousers', '#151515', 'black', 'Zara'),
      footwear: colour('Black loafers', '#131313', 'black', 'Mango'),
    },
  },
  {
    id: 'grey-shades',
    name: 'Shades of grey',
    occasion: 'Office',
    tones: ['grey'],
    why: 'Light, mid and charcoal grey in steps; charcoal suede keeps the trousers’ line',
    colours: {
      outerwear: colour('Charcoal overshirt', '#3B3D42', 'grey', 'Zara'),
      upper: colour('Light grey Oxford shirt', '#D3D4D6', 'grey', 'Uniqlo'),
      lower: colour('Mid-grey wool trousers', '#85878B', 'grey', 'Mango'),
      footwear: colour('Charcoal suede derbies', '#6A6A6E', 'grey', 'Zara'),
    },
  },
  {
    id: 'greymarl-navy',
    name: 'Grey marl and navy',
    occasion: 'Everyday',
    tones: ['grey', 'blue'],
    why: 'A grey melange tee between navy layers; navy sneakers make one long navy leg',
    colours: {
      outerwear: colour('Navy overshirt', '#1F2A44', 'navy', 'H&M'),
      upper: colour('Grey melange tee', '#A3A3A5', 'grey', 'Jockey'),
      lower: colour('Navy chinos', '#26304A', 'navy', 'Uniqlo'),
      footwear: colour('Navy canvas sneakers', '#222B40', 'navy', 'H&M'),
    },
  },
  {
    id: 'gym-monochrome',
    name: 'Gym monochrome',
    occasion: 'Gym',
    tones: ['black', 'grey'],
    why: 'A grey melange tee as the lighter step between a black hoodie and black shorts',
    colours: {
      outerwear: colour('Black zip hoodie', '#151515', 'black', 'Jockey'),
      upper: colour('Grey melange training tee', '#8E8F92', 'grey', 'Jockey'),
      lower: colour('Black training shorts', '#1A1A1A', 'black', 'H&M'),
      footwear: colour('Black training shoes', '#161616', 'black', 'Nike'),
    },
  },
  {
    id: 'gym-olive',
    name: 'Olive and charcoal',
    occasion: 'Gym',
    tones: ['olive', 'grey'],
    why: 'A light olive tee over charcoal shorts, the dark olive hoodie open on top',
    colours: {
      outerwear: colour('Dark olive zip hoodie', '#3B3D2E', 'olive', 'H&M'),
      upper: colour('Olive training tee', '#8A8B78', 'olive', 'Uniqlo'),
      lower: colour('Charcoal training shorts', '#2E3033', 'grey', 'Decathlon'),
      footwear: colour('Charcoal trainers', '#333438', 'grey', 'PUMA'),
    },
  },
  {
    id: 'gym-maroon',
    name: 'Maroon and black',
    occasion: 'Gym',
    tones: ['maroon', 'black'],
    why: 'Maroon as the one accent up top, black from the waist down',
    colours: {
      outerwear: colour('Black track jacket', '#121212', 'black', 'Adidas'),
      upper: colour('Maroon training tee', '#7E3341', 'red', 'Jockey'),
      lower: colour('Black joggers', '#181818', 'black', 'Jockey'),
      footwear: colour('Black training shoes', '#141414', 'black', 'Adidas'),
    },
  },
  {
    id: 'run-volt',
    name: 'Volt and charcoal',
    occasion: 'Running',
    tones: ['grey', 'black'],
    why: 'Volt stays visible on the road; charcoal shorts and grey shoes keep one leg line',
    colours: {
      outerwear: colour('Black running jacket', '#141414', 'black', 'Nike'),
      upper: colour('Volt running tee', '#C9DB4C', 'yellow', 'Decathlon'),
      lower: colour('Charcoal running shorts', '#4A4C50', 'grey', 'Decathlon'),
      footwear: colour('Grey running shoes', '#55575C', 'grey', 'Nike'),
    },
  },
  {
    id: 'run-cobalt',
    name: 'Cobalt and navy',
    occasion: 'Running',
    tones: ['blue'],
    why: 'Bright cobalt as the one accent over navy shorts and navy shoes',
    colours: {
      outerwear: colour('Navy running jacket', '#1A2238', 'navy', 'Adidas'),
      upper: colour('Cobalt running tee', '#3F6FD0', 'blue', 'Decathlon'),
      lower: colour('Navy running shorts', '#1F2A44', 'navy', 'Uniqlo'),
      footwear: colour('Navy running shoes', '#26304A', 'navy', 'Adidas'),
    },
  },
  {
    id: 'run-ember',
    name: 'Ember and slate',
    occasion: 'Running',
    tones: ['grey'],
    why: 'Hi-vis orange as the one accent; slate shorts run into slate shoes',
    colours: {
      outerwear: colour('Charcoal windbreaker', '#2F3135', 'grey', 'Decathlon'),
      upper: colour('Ember-orange running tee', '#E9743F', 'orange', 'PUMA'),
      lower: colour('Slate running shorts', '#4F535A', 'grey', 'H&M'),
      footwear: colour('Slate running shoes', '#5A5E66', 'grey', 'PUMA'),
    },
  },
  {
    id: 'white-stone-navy',
    name: 'Navy, stone and white',
    occasion: 'Everyday',
    tones: ['blue', 'off-white'],
    why: 'White sneakers under light stone chinos keep the leg one light line; navy frames the chest',
    colours: {
      outerwear: colour('Navy overshirt', '#1F2A44', 'navy', 'Zara'),
      upper: colour('White tee', '#F4F3EF', 'white', 'Uniqlo'),
      lower: colour('Light stone chinos', '#C2B9A6', 'beige', 'H&M'),
      footwear: colour('White leather sneakers', '#F2F1EC', 'white', 'Zara'),
    },
  },
  {
    id: 'white-light-denim',
    name: 'White and light denim',
    occasion: 'Street',
    tones: ['blue', 'grey', 'off-white'],
    styles: ['streetwear'],
    why: 'Bleached denim sits close to white sneakers, so the leg runs long; charcoal open on top',
    colours: {
      outerwear: colour('Charcoal overshirt', '#3B3D42', 'grey', 'H&M'),
      upper: colour('White tee', '#F4F3EF', 'white', 'Uniqlo'),
      lower: colour('Bleached light-wash jeans', '#A7BBD3', 'blue', 'Zara'),
      footwear: colour('White canvas sneakers', '#F4F3EE', 'white', 'H&M'),
    },
  },
  {
    id: 'white-camel-resort',
    name: 'White and camel',
    occasion: 'Resort',
    tones: ['earth', 'grey', 'off-white'],
    why: 'Camel linen open over white, light grey linen into white espadrilles: cool and light',
    colours: {
      outerwear: colour('Camel linen shirt, open', '#B08D66', 'brown', 'Mango'),
      upper: colour('White tee', '#F4F3EF', 'white', 'Uniqlo'),
      lower: colour('Light grey linen trousers', '#B7B7B3', 'grey', 'Rare Rabbit'),
      footwear: colour('White espadrilles', '#F1EEE6', 'white', 'Mango'),
    },
  },
  {
    id: 'camel-khaki',
    name: 'Camel and khaki',
    occasion: 'Smart casual',
    tones: ['earth', 'blue', 'off-white'],
    styles: ['old-money'],
    why: 'Camel suede loafers in the khaki’s tone lengthen the leg; navy frames a white Oxford',
    colours: {
      outerwear: colour('Navy blazer', '#1E2840', 'navy', 'Zara'),
      upper: colour('White Oxford shirt', '#F3F3F0', 'white', 'Uniqlo'),
      lower: colour('Khaki chinos', '#B39B78', 'beige', 'Uniqlo'),
      footwear: colour('Camel suede loafers', '#A8825A', 'brown', 'Zara'),
    },
  },
  {
    id: 'tan-grey',
    name: 'Tan and grey',
    occasion: 'Office',
    tones: ['grey', 'earth', 'off-white'],
    styles: ['old-money'],
    why: 'Tan leather under mid-grey wool, in one tone; an ecru Oxford lifts the shoulders',
    colours: {
      outerwear: colour('Charcoal blazer', '#3A3C41', 'grey', 'Mango'),
      upper: colour('Ecru Oxford shirt', '#EDE7D9', 'cream', 'Rare Rabbit'),
      lower: colour('Mid-grey wool trousers', '#85878B', 'grey', 'Zara'),
      footwear: colour('Tan leather derbies', '#9C7048', 'brown', 'Zara'),
    },
  },
  {
    id: 'brown-olive',
    name: 'Brown and olive',
    occasion: 'Weekend',
    tones: ['earth', 'olive', 'off-white'],
    why: 'Brown suede boots in the olive chinos’ tone; cream up top, brown suede open over it',
    colours: {
      outerwear: colour('Dark brown suede overshirt', '#4A3628', 'brown', 'Zara'),
      upper: colour('Cream tee', '#EFE8D8', 'cream', 'Uniqlo'),
      lower: colour('Olive chinos', '#6B6A4A', 'olive', 'H&M'),
      footwear: colour('Brown suede chukka boots', '#5C4635', 'brown', 'Mango'),
    },
  },
  {
    id: 'camel-navy',
    name: 'Camel and navy',
    occasion: 'Date night',
    tones: ['earth', 'blue'],
    styles: ['old-money'],
    why: 'A camel knit between navy layers; dark brown suede runs into navy trousers',
    colours: {
      outerwear: colour('Navy blazer', '#1E2840', 'navy', 'Zara'),
      upper: colour('Camel knit polo', '#B08A5E', 'brown', 'Zara'),
      lower: colour('Navy wool trousers', '#1F2A44', 'navy', 'Mango'),
      footwear: colour('Dark brown suede loafers', '#3A2A20', 'brown', 'Zara'),
    },
  },
  {
    id: 'brown-shades',
    name: 'Shades of brown',
    occasion: 'Evening',
    tones: ['earth'],
    why: 'A taupe knit as the light step in a deep brown palette, brown boots under brown trousers',
    colours: {
      outerwear: colour('Chocolate overshirt', '#3E2D24', 'brown', 'Zara'),
      upper: colour('Taupe knit polo', '#9A8A77', 'beige', 'Zara'),
      lower: colour('Dark brown trousers', '#35281F', 'brown', 'Zara'),
      footwear: colour('Dark brown Chelsea boots', '#2E221B', 'brown', 'Zara'),
    },
  },
  {
    id: 'street-varsity',
    name: 'Varsity green',
    occasion: 'Street',
    tones: ['olive', 'grey'],
    styles: ['streetwear'],
    why: 'A bottle-green bomber open over a white graphic tee; grey jeans run into grey retro sneakers',
    colours: {
      outerwear: colour('Bottle-green bomber', '#2F4A3A', 'green', 'H&M'),
      upper: colour('White graphic tee', '#F3F2EE', 'white', 'H&M'),
      lower: colour('Grey straight jeans', '#8A8C90', 'grey', 'Zara'),
      footwear: colour('Grey retro sneakers', '#8E8E8A', 'grey', 'H&M'),
    },
  },
  {
    id: 'street-denim-jacket',
    name: 'Denim jacket and stone',
    occasion: 'Street',
    tones: ['blue', 'off-white'],
    styles: ['streetwear'],
    why: 'A light-wash denim jacket as the one accent; stone trousers into white sneakers keep the leg light',
    colours: {
      outerwear: colour('Light-wash denim jacket', '#8FA5C0', 'blue', 'Zara'),
      upper: colour('White heavyweight tee', '#F4F3EF', 'white', 'Uniqlo'),
      lower: colour('Stone straight trousers', '#C2B9A6', 'beige', 'H&M'),
      footwear: colour('White leather sneakers', '#F2F1EC', 'white', 'Zara'),
    },
  },
  {
    id: 'street-lilac',
    name: 'Lilac and black',
    occasion: 'Street',
    tones: ['lavender', 'black', 'grey'],
    styles: ['streetwear', 'pastels'],
    why: 'A lilac graphic tee under a black denim jacket; grey jeans and grey suede keep one leg line',
    colours: {
      outerwear: colour('Black denim jacket', '#1C1C1E', 'black', 'H&M'),
      upper: colour('Lilac graphic tee', '#C9BEDD', 'purple', 'H&M'),
      lower: colour('Grey straight jeans', '#85878B', 'grey', 'Zara'),
      footwear: colour('Grey suede sneakers', '#7E7F83', 'grey', 'Zara'),
    },
  },
  {
    id: 'print-terracotta',
    name: 'Terracotta print',
    occasion: 'Resort',
    tones: ['earth'],
    styles: ['prints'],
    why: 'A terracotta floral camp shirt worn open over white; sand linen and sand suede below',
    colours: {
      outerwear: colour('Terracotta floral camp shirt, open', '#B8653F', 'orange', 'Rare Rabbit'),
      upper: colour('White tee', '#F4F3EF', 'white', 'Uniqlo'),
      lower: colour('Sand linen trousers', '#C2AE8A', 'beige', 'Mango'),
      footwear: colour('Sand suede loafers', '#B39C79', 'beige', 'Mango'),
    },
  },
  {
    id: 'print-navy-floral',
    name: 'Navy floral',
    occasion: 'Date night',
    tones: ['blue', 'off-white'],
    styles: ['prints'],
    why: 'A navy floral shirt open over ecru reads as a dark frame; stone linen into stone suede',
    colours: {
      outerwear: colour('Navy floral print shirt, open', '#24304D', 'navy', 'Zara'),
      upper: colour('Ecru tee', '#EEE8DA', 'cream', 'Uniqlo'),
      lower: colour('Stone linen trousers', '#B3A994', 'beige', 'Zara'),
      footwear: colour('Stone suede loafers', '#A9A08B', 'beige', 'Mango'),
    },
  },
  {
    id: 'print-mono',
    name: 'Monochrome print',
    occasion: 'Street',
    tones: ['black', 'grey'],
    styles: ['prints', 'streetwear'],
    why: 'A black-and-white abstract print open over a white tee; ash jeans and ash suede below',
    colours: {
      outerwear: colour('Black-and-white abstract print shirt, open', '#1E1E1E', 'black', 'H&M'),
      upper: colour('White tee', '#F4F3EF', 'white', 'Uniqlo'),
      lower: colour('Ash-grey jeans', '#8C8C8C', 'grey', 'Zara'),
      footwear: colour('Ash suede sneakers', '#7F7F7F', 'grey', 'Zara'),
    },
  },
  {
    id: 'print-sage-tropical',
    name: 'Tropical print',
    occasion: 'Weekend',
    tones: ['olive', 'blue'],
    styles: ['prints'],
    why: 'A sage tropical print open over off-white, light denim shorts and light grey suede: easy and young',
    colours: {
      outerwear: colour('Sage tropical print shirt, open', '#7F9076', 'green', 'Rare Rabbit'),
      upper: colour('Off-white tee', '#F2EFE6', 'white', 'Uniqlo'),
      lower: colour('Light-wash denim shorts', '#8FA5C0', 'blue', 'Zara'),
      footwear: colour('Light grey suede sneakers', '#A7A9AB', 'grey', 'H&M'),
    },
  },
  {
    id: 'oldmoney-riviera',
    name: 'Riviera',
    occasion: 'Resort',
    tones: ['off-white', 'earth', 'blue'],
    styles: ['old-money'],
    why: 'A navy cardigan over a cream knit polo, pleated beige linen and sand suede loafers',
    colours: {
      outerwear: colour('Navy knit cardigan, open', '#1F2A44', 'navy', 'Massimo Dutti'),
      upper: colour('Cream knit polo', '#EFE8D8', 'cream', 'Zara'),
      lower: colour('Beige pleated linen trousers', '#BBA684', 'beige', 'Massimo Dutti'),
      footwear: colour('Sand suede loafers', '#A99577', 'beige', 'Mango'),
    },
  },
  {
    id: 'oldmoney-flannel',
    name: 'Grey flannel and tan',
    occasion: 'Smart casual',
    tones: ['grey', 'earth'],
    styles: ['old-money'],
    why: 'A charcoal blazer over a white piqué polo; light grey flannel into light tan suede',
    colours: {
      outerwear: colour('Charcoal unstructured blazer', '#3A3C41', 'grey', 'Massimo Dutti'),
      upper: colour('White piqué polo', '#F4F3EF', 'white', 'Uniqlo'),
      lower: colour('Light grey flannel trousers', '#A9AAAC', 'grey', 'Zara'),
      footwear: colour('Light tan suede loafers', '#B08F6A', 'brown', 'Massimo Dutti'),
    },
  },
  {
    id: 'oldmoney-forest',
    name: 'Forest green and cream',
    occasion: 'Weekend',
    tones: ['olive', 'off-white', 'earth'],
    styles: ['old-money'],
    why: 'A forest-green cardigan as the one accent over a cream Oxford; fawn chinos into tan suede',
    colours: {
      outerwear: colour('Forest-green knit cardigan, open', '#2F4A3A', 'green', 'Massimo Dutti'),
      upper: colour('Cream Oxford shirt', '#EFE8D8', 'cream', 'Uniqlo'),
      lower: colour('Fawn chinos', '#A89A80', 'beige', 'Zara'),
      footwear: colour('Tan suede loafers', '#9A7B58', 'brown', 'Massimo Dutti'),
    },
  },
  {
    id: 'ethnic-ivory-maroon',
    name: 'Ivory and maroon',
    occasion: 'Wedding',
    tones: ['maroon', 'off-white'],
    styles: ['ethnic'],
    why: 'A maroon Nehru jacket frames an ivory kurta; champagne pyjama into gold-tan mojaris',
    colours: {
      outerwear: colour('Maroon Nehru jacket', '#5E1E2A', 'red', 'Manyavar'),
      upper: colour('Ivory kurta', '#F1EADB', 'cream', 'Manyavar'),
      lower: colour('Champagne straight pyjama', '#C4AE87', 'beige', 'Manyavar'),
      footwear: colour('Gold-tan mojaris', '#B8996A', 'beige', 'Tasva'),
    },
  },
  {
    id: 'ethnic-green-gold',
    name: 'Bottle green and gold',
    occasion: 'Wedding',
    tones: ['olive', 'earth', 'off-white'],
    styles: ['ethnic'],
    why: 'A bottle-green Nehru jacket over off-white, gold-beige pyjama and antique-gold juttis',
    colours: {
      outerwear: colour('Bottle-green Nehru jacket', '#23402F', 'green', 'Tasva'),
      upper: colour('Off-white kurta', '#EFE8D6', 'cream', 'Tasva'),
      lower: colour('Gold-beige straight pyjama', '#BFA57A', 'beige', 'Tasva'),
      footwear: colour('Antique-gold juttis', '#A8875A', 'brown', 'Tasva'),
    },
  },
  {
    id: 'ethnic-blush-navy',
    name: 'Blush and navy',
    occasion: 'Festive',
    tones: ['pink', 'blue'],
    styles: ['ethnic', 'pastels'],
    why: 'A blush kurta as the one soft accent under a navy Nehru jacket, for an anniversary or family dinner',
    colours: {
      outerwear: colour('Navy Nehru jacket', '#1F2A44', 'navy', 'Manyavar'),
      upper: colour('Blush-pink kurta', '#EBCFCB', 'pink', 'Manyavar'),
      lower: colour('Beige straight pyjama', '#A99878', 'beige', 'Manyavar'),
      footwear: colour('Tan juttis', '#9C7E5C', 'brown', 'Tasva'),
    },
  },
  {
    id: 'ethnic-midnight-champagne',
    name: 'Midnight and champagne',
    occasion: 'Wedding',
    tones: ['blue', 'earth'],
    styles: ['ethnic'],
    why: 'A midnight velvet Nehru jacket over a champagne kurta for the reception; fawn pyjama, gold mojaris',
    colours: {
      outerwear: colour('Midnight-blue velvet Nehru jacket', '#1C2236', 'navy', 'Manyavar'),
      upper: colour('Champagne silk-blend kurta', '#D8C49A', 'beige', 'Manyavar'),
      lower: colour('Fawn straight pyjama', '#9E8E73', 'beige', 'Manyavar'),
      footwear: colour('Antique-gold mojaris', '#9A8258', 'beige', 'Manyavar'),
    },
  },
  {
    id: 'ethnic-haldi',
    name: 'Haldi marigold',
    occasion: 'Festive',
    tones: ['yellow', 'olive'],
    styles: ['ethnic'],
    why: 'A marigold kurta as the one bright accent for a haldi, an olive Nehru jacket and tan kolhapuris',
    colours: {
      outerwear: colour('Olive Nehru jacket', '#5B5B3C', 'olive', 'Tasva'),
      upper: colour('Marigold-yellow kurta', '#E8C25A', 'yellow', 'Tasva'),
      lower: colour('Fawn straight pyjama', '#9E8E73', 'beige', 'Tasva'),
      footwear: colour('Tan kolhapuris', '#9C7E5C', 'brown', 'Tasva'),
    },
  },
  {
    id: 'suit-navy',
    name: 'Navy suit',
    occasion: 'Conference',
    tones: ['blue', 'off-white'],
    styles: ['suits'],
    why: 'The classic: a navy suit builds the shoulder line, white poplin lifts the face, dark brown oxfords match the trousers',
    colours: {
      outerwear: colour('Navy suit jacket', '#1F2A44', 'navy', 'Massimo Dutti'),
      upper: colour('White poplin shirt', '#F5F5F2', 'white', 'Louis Philippe'),
      lower: colour('Navy suit trousers', '#1F2A44', 'navy', 'Massimo Dutti'),
      footwear: colour('Dark brown leather oxfords', '#3A2A20', 'brown', 'Massimo Dutti'),
    },
  },
  {
    id: 'suit-charcoal',
    name: 'Charcoal suit',
    occasion: 'Semi-formal',
    tones: ['grey', 'blue', 'black'],
    styles: ['suits'],
    why: 'A sky-blue shirt as the one accent in charcoal; black oxfords keep the leg one dark line',
    colours: {
      outerwear: colour('Charcoal suit jacket', '#36383C', 'grey', 'Raymond'),
      upper: colour('Sky-blue poplin shirt', '#C7D6E8', 'blue', 'Massimo Dutti'),
      lower: colour('Charcoal suit trousers', '#36383C', 'grey', 'Raymond'),
      footwear: colour('Black leather oxfords', '#141414', 'black', 'Louis Philippe'),
    },
  },
  {
    id: 'suit-mid-grey',
    name: 'Mid-grey suit',
    occasion: 'Office',
    tones: ['grey', 'earth'],
    styles: ['suits'],
    why: 'An easy team-meeting suit: mid-grey over a white shirt, a step apart, with mid-brown derbies in its tone',
    colours: {
      outerwear: colour('Mid-grey suit jacket', '#7F8185', 'grey', 'Mango'),
      upper: colour('White Oxford shirt', '#F3F3F0', 'white', 'Uniqlo'),
      lower: colour('Mid-grey suit trousers', '#7F8185', 'grey', 'Mango'),
      footwear: colour('Mid-brown leather derbies', '#7A5A40', 'brown', 'Zara'),
    },
  },
  {
    id: 'suit-beige-linen',
    name: 'Beige linen suit',
    occasion: 'Semi-formal',
    tones: ['earth', 'off-white'],
    styles: ['suits'],
    why: 'A beige linen suit for daytime events in the heat; white linen shirt, tan suede loafers in its tone',
    colours: {
      outerwear: colour('Beige linen suit jacket', '#BBA684', 'beige', 'Zara'),
      upper: colour('White linen shirt', '#F4F3EF', 'white', 'Zara'),
      lower: colour('Beige linen suit trousers', '#BBA684', 'beige', 'Zara'),
      footwear: colour('Tan suede loafers', '#A88B67', 'brown', 'Massimo Dutti'),
    },
  },
  {
    id: 'suit-light-grey',
    name: 'Light grey suit',
    occasion: 'Conference',
    tones: ['grey', 'earth', 'off-white'],
    styles: ['suits'],
    why: 'A light grey suit for a daytime stage; white shirt a step lighter, tan loafers in the trousers’ tone',
    colours: {
      outerwear: colour('Light grey suit jacket', '#A9AAAC', 'grey', 'Massimo Dutti'),
      upper: colour('White poplin shirt', '#F5F5F2', 'white', 'Uniqlo'),
      lower: colour('Light grey suit trousers', '#A9AAAC', 'grey', 'Massimo Dutti'),
      footwear: colour('Tan leather loafers', '#A27A55', 'brown', 'Massimo Dutti'),
    },
  },
  {
    id: 'suit-olive',
    name: 'Olive suit',
    occasion: 'Semi-formal',
    tones: ['olive', 'off-white', 'earth'],
    styles: ['suits'],
    why: 'A younger take: an olive suit over an ecru shirt, dark brown suede loafers to match',
    colours: {
      outerwear: colour('Olive suit jacket', '#5B5B3C', 'olive', 'Zara'),
      upper: colour('Ecru shirt', '#EDE7D9', 'cream', 'Zara'),
      lower: colour('Olive suit trousers', '#5B5B3C', 'olive', 'Zara'),
      footwear: colour('Dark brown suede loafers', '#4A3426', 'brown', 'Zara'),
    },
  },
  {
    id: 'suit-brown',
    name: 'Brown suit',
    occasion: 'Semi-formal',
    tones: ['earth', 'off-white'],
    styles: ['suits', 'old-money'],
    why: 'A chocolate suit over an ecru shirt: warm and quiet, with dark brown suede in the same tone',
    colours: {
      outerwear: colour('Chocolate suit jacket', '#4A3426', 'brown', 'Massimo Dutti'),
      upper: colour('Ecru shirt', '#EDE7D9', 'cream', 'Massimo Dutti'),
      lower: colour('Chocolate suit trousers', '#4A3426', 'brown', 'Massimo Dutti'),
      footwear: colour('Dark brown suede loafers', '#3A2A20', 'brown', 'Massimo Dutti'),
    },
  },
  {
    id: 'suit-navy-tee',
    name: 'Navy suit and tee',
    occasion: 'Conference',
    tones: ['blue', 'off-white'],
    styles: ['suits', 'streetwear'],
    why: 'A navy suit over a white tee for a relaxed conference; navy suede sneakers keep the leg one line',
    colours: {
      outerwear: colour('Navy suit jacket', '#1F2A44', 'navy', 'Zara'),
      upper: colour('White crew-neck tee', '#F4F3EF', 'white', 'Uniqlo'),
      lower: colour('Navy suit trousers', '#1F2A44', 'navy', 'Zara'),
      footwear: colour('Navy suede sneakers', '#26304A', 'navy', 'Zara'),
    },
  },
  {
    id: 'gym-navy-sky',
    name: 'Navy and sky',
    occasion: 'Gym',
    tones: ['blue'],
    styles: ['pastels'],
    why: 'A sky-blue tee as the one accent between a navy hoodie and slate-navy shorts',
    colours: {
      outerwear: colour('Navy zip hoodie', '#1F2A44', 'navy', 'Jockey'),
      upper: colour('Sky-blue training tee', '#9DB7D5', 'blue', 'Gymshark'),
      lower: colour('Slate-navy training shorts', '#3A4660', 'navy', 'Decathlon'),
      footwear: colour('Navy trainers', '#2A3550', 'navy', 'Nike'),
    },
  },
  {
    id: 'gym-sand-olive',
    name: 'Sand and olive',
    occasion: 'Gym',
    tones: ['olive', 'earth'],
    why: 'A sand tee over olive shorts, olive track jacket on top and olive trainers to match',
    colours: {
      outerwear: colour('Dark olive track jacket', '#3B3D2E', 'olive', 'Adidas'),
      upper: colour('Sand training tee', '#C9BBA0', 'beige', 'Gymshark'),
      lower: colour('Olive training shorts', '#5B5B3C', 'olive', 'Fuaark'),
      footwear: colour('Olive trainers', '#5E5A45', 'olive', 'PUMA'),
    },
  },
  {
    id: 'gym-offwhite-grey',
    name: 'Off-white and grey',
    occasion: 'Gym',
    tones: ['off-white', 'grey', 'black'],
    why: 'An off-white tee lifts the shoulders over mid-grey shorts; a black hoodie for the walk in',
    colours: {
      outerwear: colour('Black zip hoodie', '#141414', 'black', 'Nike'),
      upper: colour('Off-white training tee', '#F2EFE6', 'white', 'Uniqlo'),
      lower: colour('Mid-grey training shorts', '#6E7075', 'grey', 'H&M'),
      footwear: colour('Grey trainers', '#686A6F', 'grey', 'Nike'),
    },
  },
  {
    id: 'gym-forest-black',
    name: 'Forest and black',
    occasion: 'Gym',
    tones: ['olive', 'black'],
    why: 'Forest green as the one accent up top, black from the waist down',
    colours: {
      outerwear: colour('Black track jacket', '#141414', 'black', 'PUMA'),
      upper: colour('Forest-green training tee', '#3F5E4A', 'green', 'Fuaark'),
      lower: colour('Black training shorts', '#181818', 'black', 'Fuaark'),
      footwear: colour('Black trainers', '#151515', 'black', 'PUMA'),
    },
  },
  {
    id: 'gym-steel-charcoal',
    name: 'Steel blue and charcoal',
    occasion: 'Gym',
    tones: ['blue', 'grey'],
    why: 'A steel-blue tee over charcoal joggers, a charcoal hoodie open on top and charcoal trainers',
    colours: {
      outerwear: colour('Charcoal zip hoodie', '#36383C', 'grey', 'H&M'),
      upper: colour('Steel-blue training tee', '#6F8BA8', 'blue', 'Decathlon'),
      lower: colour('Charcoal joggers', '#36383C', 'grey', 'Jockey'),
      footwear: colour('Charcoal trainers', '#3A3C40', 'grey', 'Adidas'),
    },
  },
  {
    id: 'ethnic-black-red',
    name: 'Black and red',
    occasion: 'Engagement',
    tones: ['red', 'black'],
    styles: ['ethnic'],
    why: 'A deep red kurta under a black Nehru jacket puts the colour at the chest; black pyjama and mojaris make one long line',
    colours: {
      outerwear: colour('Black Nehru jacket', '#121212', 'black', 'Manyavar'),
      upper: colour('Deep red kurta', '#A3242E', 'red', 'Manyavar'),
      lower: colour('Black straight pyjama', '#161616', 'black', 'Manyavar'),
      footwear: colour('Black mojaris', '#141414', 'black', 'Tasva'),
    },
  },
  {
    id: 'ethnic-black-gold',
    name: 'Black and gold',
    occasion: 'Wedding',
    tones: ['black', 'earth'],
    styles: ['ethnic'],
    why: 'A gold kurta glows under a black Nehru jacket for the reception; bronze pyjama into bronze juttis',
    colours: {
      outerwear: colour('Black Nehru jacket', '#121212', 'black', 'Tasva'),
      upper: colour('Antique-gold kurta', '#C9AE74', 'beige', 'Tasva'),
      lower: colour('Bronze straight pyjama', '#8C6A3F', 'brown', 'Tasva'),
      footwear: colour('Bronze juttis', '#7E5F3A', 'brown', 'Tasva'),
    },
  },
  {
    id: 'ethnic-black-silver',
    name: 'Black and silver',
    occasion: 'Engagement',
    tones: ['black', 'grey'],
    styles: ['ethnic'],
    why: 'Monochrome for the ring ceremony: a silver-grey kurta under black, mid-grey pyjama and grey juttis',
    colours: {
      outerwear: colour('Black velvet Nehru jacket', '#141414', 'black', 'Manyavar'),
      upper: colour('Silver-grey kurta', '#BFC0C2', 'grey', 'Manyavar'),
      lower: colour('Mid-grey straight pyjama', '#7D7F83', 'grey', 'Manyavar'),
      footwear: colour('Grey juttis', '#6E7074', 'grey', 'Tasva'),
    },
  },
  {
    id: 'ethnic-royal-ivory',
    name: 'Royal blue and ivory',
    occasion: 'Wedding',
    tones: ['blue', 'off-white'],
    styles: ['ethnic'],
    why: 'A royal-blue Nehru jacket as the one accent over ivory; champagne pyjama into gold-tan mojaris',
    colours: {
      outerwear: colour('Royal-blue Nehru jacket', '#2A4590', 'blue', 'Manyavar'),
      upper: colour('Ivory kurta', '#F1EADB', 'cream', 'Manyavar'),
      lower: colour('Champagne straight pyjama', '#C4AE87', 'beige', 'Manyavar'),
      footwear: colour('Gold-tan mojaris', '#B8996A', 'beige', 'Tasva'),
    },
  },
  {
    id: 'ethnic-mint-gold',
    name: 'Mint and gold',
    occasion: 'Festive',
    tones: ['olive', 'earth'],
    styles: ['ethnic'],
    why: 'A mint kurta under a gold-beige Nehru jacket for a mehendi or day function; beige pyjama, tan juttis',
    colours: {
      outerwear: colour('Gold-beige Nehru jacket', '#A88E60', 'beige', 'Tasva'),
      upper: colour('Mint kurta', '#CFE3D3', 'green', 'Tasva'),
      lower: colour('Beige straight pyjama', '#A99878', 'beige', 'Tasva'),
      footwear: colour('Tan juttis', '#9C7E5C', 'brown', 'Tasva'),
    },
  },
  {
    id: 'own-black-olive',
    name: 'Black tee and olive',
    occasion: 'Street',
    tones: ['black', 'olive'],
    styles: ['streetwear'],
    why: 'Your black tee and black jeans as one dark base; an olive overshirt open on top brings light to the shoulders',
    colours: {
      outerwear: colour('Olive overshirt, open', '#5B5B3C', 'olive', 'H&M'),
      upper: colour('Black graphic tee', '#1C1C1C', 'black', 'Deployed'),
      lower: colour('Black jeans', '#1C1C1C', 'black', 'Zara'),
      footwear: colour('Black leather Chelsea boots', '#1C1C1C', 'black', 'Zara'),
    },
  },
  {
    id: 'own-black-stone',
    name: 'Black tee and stone',
    occasion: 'Weekend',
    tones: ['black', 'earth'],
    why: 'A stone overshirt over a black tee and black chinos: light at the shoulders, one dark line below',
    colours: {
      outerwear: colour('Stone overshirt, open', '#B5AB98', 'beige', 'Zara'),
      upper: colour('Black tee', '#1C1C1C', 'black', 'Deployed'),
      lower: colour('Black chinos', '#1C1C1C', 'black', 'Zara'),
      footwear: colour('Black leather sneakers', '#1C1C1C', 'black', 'PUMA'),
    },
  },
  {
    id: 'own-black-denim-jacket',
    name: 'Black tee and denim',
    occasion: 'Street',
    tones: ['black', 'blue'],
    styles: ['streetwear'],
    why: 'A light-wash denim jacket as the one accent over an all-black base',
    colours: {
      outerwear: colour('Light-wash denim jacket', '#8FA5C0', 'blue', 'Zara'),
      upper: colour('Black graphic tee', '#1C1C1C', 'black', 'Deployed'),
      lower: colour('Black jeans', '#1C1C1C', 'black', 'Zara'),
      footwear: colour('Black sneakers', '#1C1C1C', 'black', 'PUMA'),
    },
  },
  {
    id: 'own-grey-jeans-white',
    name: 'Grey denim and white',
    occasion: 'Everyday',
    tones: ['grey', 'blue', 'off-white'],
    why: 'Your grey jeans and white sneakers under a white tee, with a navy overshirt open on top',
    colours: {
      outerwear: colour('Navy overshirt', '#1F2A44', 'navy', 'Zara'),
      upper: colour('White tee', '#F4F4F2', 'white', 'Uniqlo'),
      lower: colour('Grey faded jeans', '#7D7874', 'grey', 'Zara'),
      footwear: colour('White sneakers', '#F5F5F2', 'white', 'PUMA'),
    },
  },
  {
    id: 'own-white-shirt-black',
    name: 'Crisp white and black',
    occasion: 'Date night',
    tones: ['black', 'off-white'],
    why: 'A black jacket bridges a crisp white shirt over black jeans; black boots keep the leg one line',
    colours: {
      outerwear: colour('Black jacket', '#1C1C1C', 'black', 'Zara'),
      upper: colour('White Oxford shirt', '#F4F4F2', 'white', 'Uniqlo'),
      lower: colour('Black jeans', '#1C1C1C', 'black', 'Zara'),
      footwear: colour('Black leather Chelsea boots', '#1C1C1C', 'black', 'Zara'),
    },
  },
  {
    id: 'own-black-joggers',
    name: 'Black travel day',
    occasion: 'Travel',
    tones: ['black', 'grey'],
    styles: ['athleisure'],
    why: 'Grey melange between a black hoodie and black joggers: comfortable for a long day, still put together',
    colours: {
      outerwear: colour('Black zip hoodie', '#1C1C1C', 'black', 'Nike'),
      upper: colour('Grey melange tee', '#8E8F92', 'grey', 'Jockey'),
      lower: colour('Black straight joggers', '#1C1C1C', 'black', 'Jockey'),
      footwear: colour('Black sneakers', '#1C1C1C', 'black', 'PUMA'),
    },
  },
  {
    id: 'own-beige-boots',
    name: 'Acid wash and suede',
    occasion: 'Winter',
    tones: ['olive', 'grey', 'earth', 'off-white'],
    why: 'Your beige suede boots under acid-wash grey jeans, a white Oxford and an olive field jacket',
    colours: {
      outerwear: colour('Olive field jacket', '#5E5D3F', 'olive', 'H&M'),
      upper: colour('White Oxford shirt', '#F4F4F2', 'white', 'Uniqlo'),
      lower: colour('Acid-wash grey jeans', '#A2A29C', 'grey', 'Zara'),
      footwear: colour('Beige suede boots', '#C8AE8A', 'beige', 'Zara'),
    },
  },
  {
    id: 'own-dark-grey',
    name: 'Dark grey and black',
    occasion: 'Evening',
    tones: ['black', 'grey'],
    why: 'Ash grey as the light step over your dark grey jeans; a black overshirt and black boots frame it',
    colours: {
      outerwear: colour('Black overshirt', '#1C1C1C', 'black', 'Zara'),
      upper: colour('Ash-grey tee', '#8E8F92', 'grey', 'Jockey'),
      lower: colour('Dark grey jeans', '#4D4D4D', 'grey', 'Zara'),
      footwear: colour('Black leather Chelsea boots', '#1C1C1C', 'black', 'Zara'),
    },
  },
  {
    id: 'own-sky-stripe',
    name: 'Sky stripe on white',
    occasion: 'Resort',
    tones: ['blue', 'off-white'],
    styles: ['pastels'],
    why: 'Your sky-striped linen shirt over white linen trousers and white sneakers: cool and light in the heat',
    colours: {
      upper: colour('Sky-stripe linen shirt', '#F5F6F8', 'white', 'Zara'),
      lower: colour('White linen trousers', '#ECEBE4', 'white', 'Zara'),
      footwear: colour('White sneakers', '#F5F5F2', 'white', 'PUMA'),
    },
  },
  {
    id: 'all-white-linen',
    name: 'All-white linen',
    occasion: 'Beach',
    tones: ['off-white'],
    why: 'White linen top to bottom, the classic beach look; tan sandals warm it up',
    colours: {
      upper: colour('White linen shirt', '#F4F4F2', 'white', 'Zara'),
      lower: colour('White linen trousers', '#ECEBE4', 'white', 'Zara'),
      footwear: colour('Tan leather sandals', '#9C7E5C', 'brown', 'Zara'),
    },
  },
  {
    id: 'hot-white-khaki',
    name: 'White shirt and khaki',
    occasion: 'Office',
    tones: ['earth', 'off-white'],
    why: 'A white Oxford over khaki chinos with your tan Oxfords: a crisp three-piece for hot office days',
    colours: {
      upper: colour('White Oxford shirt', '#F4F4F2', 'white', 'Uniqlo'),
      lower: colour('Khaki chinos', '#B39B78', 'beige', 'Uniqlo'),
      footwear: colour('Tan leather oxfords', '#A8703F', 'brown', 'Louis Philippe'),
    },
  },
  {
    id: 'hot-linen-shorts',
    name: 'Sky linen and khaki',
    occasion: 'Beach',
    tones: ['blue', 'earth'],
    styles: ['pastels'],
    why: 'A sky linen shirt as the one accent over khaki shorts; your brown sandals in the shorts’ tone',
    colours: {
      upper: colour('Sky-blue linen shirt', '#BCD0E6', 'blue', 'Zara'),
      lower: colour('Khaki linen shorts', '#A8977A', 'beige', 'H&M'),
      footwear: colour('Brown leather sandals', '#7A5230', 'brown', 'Zara'),
    },
  },
  {
    id: 'hot-polo-olive',
    name: 'Knit polo and olive',
    occasion: 'Weekend',
    tones: ['olive', 'earth', 'off-white'],
    styles: ['sporty'],
    why: 'An ecru knit polo frames the face over olive chinos; tan suede loafers to match',
    colours: {
      upper: colour('Ecru knit polo', '#EAE3D2', 'cream', 'Zara'),
      lower: colour('Olive chinos', '#6B6A4A', 'olive', 'H&M'),
      footwear: colour('Tan suede loafers', '#8A6E55', 'brown', 'Zara'),
    },
  },
  {
    id: 'hot-grey-black',
    name: 'Grey and black, hot day',
    occasion: 'Everyday',
    tones: ['grey', 'black'],
    styles: ['athleisure'],
    why: 'A grey melange tee over your black shorts and black slides: easy on a 40-degree day',
    colours: {
      upper: colour('Grey melange tee', '#9A9A9C', 'grey', 'Jockey'),
      lower: colour('Black shorts', '#1C1C1C', 'black', 'H&M'),
      footwear: colour('Black slides', '#1C1C1C', 'black', 'Adidas'),
    },
  },
  {
    id: 'hot-rust-camp',
    name: 'Rust camp collar',
    occasion: 'Date night',
    tones: ['earth', 'blue'],
    why: 'A rust camp-collar shirt as the one accent over navy linen; dark brown loafers in its tone',
    colours: {
      upper: colour('Rust camp-collar shirt', '#B5653F', 'orange', 'Rare Rabbit'),
      lower: colour('Navy linen trousers', '#1F2A44', 'navy', 'Zara'),
      footwear: colour('Dark brown loafers', '#3A2A20', 'brown', 'Mango'),
    },
  },
  {
    id: 'hot-henley-denim',
    name: 'Henley and denim',
    occasion: 'Everyday',
    tones: ['blue', 'off-white'],
    why: 'An oatmeal henley over mid-blue jeans; your white sneakers keep it fresh',
    colours: {
      upper: colour('Oatmeal henley', '#DCD3C2', 'cream', 'H&M'),
      lower: colour('Mid-blue jeans', '#5E7696', 'blue', 'Zara'),
      footwear: colour('White sneakers', '#F5F5F2', 'white', 'PUMA'),
    },
  },
  {
    id: 'beach-coral',
    name: 'Coral and navy',
    occasion: 'Beach',
    tones: ['coral', 'blue'],
    why: 'A coral tee as the one bright accent over navy swim shorts and navy slides',
    colours: {
      upper: colour('Coral tee', '#E9806B', 'orange', 'H&M'),
      lower: colour('Navy swim shorts', '#1F2A44', 'navy', 'H&M'),
      footwear: colour('Navy slides', '#222B40', 'navy', 'Adidas'),
    },
  },
  {
    id: 'beach-cabana',
    name: 'Cabana stripe',
    occasion: 'Beach',
    tones: ['blue', 'earth'],
    styles: ['prints'],
    why: 'A blue-and-white striped linen shirt over khaki swim shorts; tan sandals in their tone',
    colours: {
      upper: colour('Blue-stripe linen shirt', '#C9D7E8', 'blue', 'Mango'),
      lower: colour('Khaki swim shorts', '#A8977A', 'beige', 'H&M'),
      footwear: colour('Tan leather sandals', '#9C7E5C', 'brown', 'Zara'),
    },
  },
  {
    id: 'sporty-white-polo',
    name: 'White polo and olive',
    occasion: 'Weekend',
    tones: ['olive', 'off-white'],
    styles: ['sporty'],
    why: 'A white piqué polo over olive chinos with your white sneakers: sport club, not gym',
    colours: {
      upper: colour('White piqué polo', '#F4F4F2', 'white', 'Uniqlo'),
      lower: colour('Olive chinos', '#6B6A4A', 'olive', 'H&M'),
      footwear: colour('White sneakers', '#F5F5F2', 'white', 'PUMA'),
    },
  },
  {
    id: 'sporty-sage-polo',
    name: 'Sage polo and charcoal',
    occasion: 'Smart casual',
    tones: ['olive', 'grey'],
    styles: ['sporty', 'pastels'],
    why: 'A sage knit polo as the one soft accent over charcoal chinos; grey suede sneakers in their tone',
    colours: {
      upper: colour('Sage knit polo', '#9CA88A', 'green', 'Zara'),
      lower: colour('Charcoal chinos', '#36383C', 'grey', 'Zara'),
      footwear: colour('Grey suede sneakers', '#6E7074', 'grey', 'H&M'),
    },
  },
  {
    id: 'preppy-varsity',
    name: 'Varsity and khaki',
    occasion: 'Weekend',
    tones: ['blue', 'earth', 'off-white'],
    styles: ['preppy'],
    why: 'A navy varsity jacket over a white Oxford and khaki chinos, with your white sneakers',
    colours: {
      outerwear: colour('Navy varsity jacket', '#1F2A44', 'navy', 'H&M'),
      upper: colour('White Oxford shirt', '#F4F4F2', 'white', 'Uniqlo'),
      lower: colour('Khaki chinos', '#B39B78', 'beige', 'Uniqlo'),
      footwear: colour('White sneakers', '#F5F5F2', 'white', 'PUMA'),
    },
  },
  {
    id: 'preppy-sky-shorts',
    name: 'Sky Oxford and khaki',
    occasion: 'Weekend',
    tones: ['blue', 'earth'],
    styles: ['preppy', 'pastels'],
    why: 'A sky Oxford over khaki shorts with brown boat shoes: preppy and cool',
    colours: {
      upper: colour('Sky-blue Oxford shirt', '#BCD0E6', 'blue', 'Uniqlo'),
      lower: colour('Khaki shorts', '#A08C6C', 'beige', 'Uniqlo'),
      footwear: colour('Brown boat shoes', '#6A4E38', 'brown', 'Massimo Dutti'),
    },
  },
  {
    id: 'indo-kurta-denim',
    name: 'Short kurta and denim',
    occasion: 'Festive',
    tones: ['blue', 'off-white'],
    styles: ['indo-western'],
    why: 'A white short kurta over mid-blue jeans with tan kolhapuris: easy Indo-western for a puja or family lunch',
    colours: {
      upper: colour('White short kurta', '#F1EADB', 'cream', 'Tasva'),
      lower: colour('Mid-blue jeans', '#5E7696', 'blue', 'Zara'),
      footwear: colour('Tan kolhapuris', '#9C7E5C', 'brown', 'Tasva'),
    },
  },
  {
    id: 'indo-bandhgala',
    name: 'Bandhgala and beige',
    occasion: 'Semi-formal',
    tones: ['blue', 'earth', 'off-white'],
    styles: ['indo-western'],
    why: 'A navy bandhgala over a white mandarin-collar shirt; beige trousers into tan suede loafers',
    colours: {
      outerwear: colour('Navy bandhgala jacket', '#1F2A44', 'navy', 'Manyavar'),
      upper: colour('White mandarin-collar shirt', '#F4F4F2', 'white', 'Rare Rabbit'),
      lower: colour('Beige trousers', '#B3A68C', 'beige', 'Zara'),
      footwear: colour('Tan suede loafers', '#A8825A', 'brown', 'Massimo Dutti'),
    },
  },
  {
    id: 'indo-nehru-chinos',
    name: 'Nehru jacket and chinos',
    occasion: 'Office',
    tones: ['maroon', 'earth', 'off-white'],
    styles: ['indo-western'],
    why: 'A maroon Nehru jacket over a white mandarin shirt and khaki chinos, for office celebrations',
    colours: {
      outerwear: colour('Maroon Nehru jacket', '#5E1E2A', 'red', 'Manyavar'),
      upper: colour('White mandarin-collar shirt', '#F4F4F2', 'white', 'Rare Rabbit'),
      lower: colour('Khaki chinos', '#B39B78', 'beige', 'Uniqlo'),
      footwear: colour('Tan leather loafers', '#A27A55', 'brown', 'Massimo Dutti'),
    },
  },
  {
    id: 'party-emerald',
    name: 'Emerald and black',
    occasion: 'Party',
    tones: ['teal', 'black'],
    why: 'An emerald shirt as the one rich accent between a black blazer and black trousers',
    colours: {
      outerwear: colour('Black blazer', '#121212', 'black', 'Zara'),
      upper: colour('Emerald viscose shirt', '#1F6B4F', 'green', 'Mango'),
      lower: colour('Black trousers', '#151515', 'black', 'Zara'),
      footwear: colour('Black leather Chelsea boots', '#1C1C1C', 'black', 'Zara'),
    },
  },
  {
    id: 'party-burgundy-velvet',
    name: 'Burgundy velvet',
    occasion: 'Party',
    tones: ['maroon', 'black'],
    why: 'A burgundy velvet blazer over your black tee and black trousers: rich at the shoulders, sleek below',
    colours: {
      outerwear: colour('Burgundy velvet blazer', '#5A1E2C', 'red', 'Zara'),
      upper: colour('Black tee', '#1C1C1C', 'black', 'Uniqlo'),
      lower: colour('Black trousers', '#151515', 'black', 'Zara'),
      footwear: colour('Black loafers', '#141414', 'black', 'Zara'),
    },
  },
  {
    id: 'party-silver',
    name: 'Charcoal and silver',
    occasion: 'Party',
    tones: ['grey', 'black'],
    why: 'A silver-grey shirt glows under a charcoal bomber; black jeans and boots keep it sleek',
    colours: {
      outerwear: colour('Charcoal bomber', '#36383C', 'grey', 'H&M'),
      upper: colour('Silver-grey shirt', '#BFC0C2', 'grey', 'Zara'),
      lower: colour('Black jeans', '#1C1C1C', 'black', 'Zara'),
      footwear: colour('Black leather Chelsea boots', '#1C1C1C', 'black', 'Zara'),
    },
  },
  {
    id: 'party-midnight-floral',
    name: 'Midnight floral',
    occasion: 'Party',
    tones: ['black', 'maroon'],
    styles: ['prints'],
    why: 'A black-and-wine floral shirt open over your black tee: the print is the one statement',
    colours: {
      outerwear: colour('Black-and-wine floral shirt, open', '#2A1A20', 'black', 'Zara'),
      upper: colour('Black tee', '#1C1C1C', 'black', 'Deployed'),
      lower: colour('Black jeans', '#1C1C1C', 'black', 'Zara'),
      footwear: colour('Black leather Chelsea boots', '#1C1C1C', 'black', 'Zara'),
    },
  },
  {
    id: 'street-concert',
    name: 'Concert black',
    occasion: 'Party',
    tones: ['black', 'off-white'],
    styles: ['streetwear'],
    why: 'Your white graphic tee under a black leather jacket, black jeans and boots: made for a gig',
    colours: {
      outerwear: colour('Black leather jacket', '#121212', 'black', 'Zara'),
      upper: colour('White graphic tee', '#F4F4F2', 'white', 'Deployed'),
      lower: colour('Black jeans', '#1C1C1C', 'black', 'Zara'),
      footwear: colour('Black leather Chelsea boots', '#1C1C1C', 'black', 'Zara'),
    },
  },
  {
    id: 'travel-airport',
    name: 'Airport navy',
    occasion: 'Travel',
    tones: ['blue', 'grey', 'off-white'],
    styles: ['athleisure'],
    why: 'A navy packable jacket bridges a white tee over charcoal joggers; grey knit sneakers to match',
    colours: {
      outerwear: colour('Navy packable jacket', '#1F2A44', 'navy', 'Uniqlo'),
      upper: colour('White tee', '#F4F4F2', 'white', 'Uniqlo'),
      lower: colour('Charcoal straight joggers', '#36383C', 'grey', 'Uniqlo'),
      footwear: colour('Grey knit sneakers', '#6E7074', 'grey', 'Nike'),
    },
  },
  {
    id: 'travel-olive-khaki',
    name: 'Olive and khaki travel',
    occasion: 'Travel',
    tones: ['olive', 'earth', 'off-white'],
    why: 'An olive field jacket over a white tee and khaki chinos, your white sneakers for the walking',
    colours: {
      outerwear: colour('Olive field jacket', '#5E5D3F', 'olive', 'H&M'),
      upper: colour('White tee', '#F4F4F2', 'white', 'Uniqlo'),
      lower: colour('Khaki chinos', '#B39B78', 'beige', 'Uniqlo'),
      footwear: colour('White sneakers', '#F5F5F2', 'white', 'PUMA'),
    },
  },
  {
    id: 'travel-cobalt',
    name: 'Cobalt and charcoal',
    occasion: 'Travel',
    tones: ['blue', 'grey'],
    styles: ['athleisure'],
    why: 'A cobalt tee as the one accent over charcoal joggers, a grey hoodie open on top',
    colours: {
      outerwear: colour('Grey zip hoodie', '#8E8F92', 'grey', 'Uniqlo'),
      upper: colour('Cobalt tee', '#3F6FD0', 'blue', 'Uniqlo'),
      lower: colour('Charcoal straight joggers', '#36383C', 'grey', 'Uniqlo'),
      footwear: colour('Grey knit sneakers', '#6E7074', 'grey', 'Nike'),
    },
  },
  {
    id: 'monsoon-mustard',
    name: 'Mustard and navy',
    occasion: 'Monsoon',
    tones: ['yellow', 'blue'],
    why: 'A mustard tee brightens a grey day under a navy rain jacket; navy below hides the splashes',
    colours: {
      outerwear: colour('Navy rain jacket', '#1F2A44', 'navy', 'Decathlon'),
      upper: colour('Mustard tee', '#D4A63A', 'yellow', 'H&M'),
      lower: colour('Navy quick-dry chinos', '#222B40', 'navy', 'Uniqlo'),
      footwear: colour('Navy rubber-sole sneakers', '#26304A', 'navy', 'H&M'),
    },
  },
  {
    id: 'monsoon-olive',
    name: 'Olive rain',
    occasion: 'Monsoon',
    tones: ['olive', 'grey', 'black'],
    why: 'An olive rain jacket over grey melange, black quick-dry trousers and black rubber sandals',
    colours: {
      outerwear: colour('Olive rain jacket', '#4B4C33', 'olive', 'Decathlon'),
      upper: colour('Grey melange tee', '#8E8F92', 'grey', 'Jockey'),
      lower: colour('Black quick-dry trousers', '#1C1C1C', 'black', 'Uniqlo'),
      footwear: colour('Black rubber sandals', '#1C1C1C', 'black', 'Adidas'),
    },
  },
  {
    id: 'monsoon-teal',
    name: 'Teal and charcoal',
    occasion: 'Monsoon',
    tones: ['teal', 'grey'],
    why: 'A teal tee as the one accent under a charcoal windcheater; charcoal below and black slides',
    colours: {
      outerwear: colour('Charcoal windcheater', '#2F3135', 'grey', 'Decathlon'),
      upper: colour('Teal tee', '#2E7C7C', 'green', 'H&M'),
      lower: colour('Charcoal quick-dry trousers', '#36383C', 'grey', 'Uniqlo'),
      footwear: colour('Black slides', '#1C1C1C', 'black', 'Adidas'),
    },
  },
  {
    id: 'winter-camel-coat',
    name: 'Camel over charcoal',
    occasion: 'Winter',
    tones: ['earth', 'grey'],
    styles: ['old-money'],
    why: 'A camel overcoat over a charcoal rollneck and charcoal wool: one long dark line, light at the shoulders',
    colours: {
      outerwear: colour('Camel wool overcoat', '#B08A5E', 'brown', 'Mango'),
      upper: colour('Charcoal rollneck', '#36383C', 'grey', 'Uniqlo'),
      lower: colour('Charcoal wool trousers', '#36383C', 'grey', 'Zara'),
      footwear: colour('Dark brown leather boots', '#3E2B20', 'brown', 'Zara'),
    },
  },
  {
    id: 'winter-cable-navy',
    name: 'Cable knit and navy',
    occasion: 'Winter',
    tones: ['blue', 'off-white', 'grey'],
    styles: ['old-money', 'preppy'],
    why: 'A cream cable-knit sweater under a navy peacoat; grey flannel into tan suede boots',
    colours: {
      outerwear: colour('Navy wool peacoat', '#1F2A44', 'navy', 'Zara'),
      upper: colour('Cream cable-knit sweater', '#EDE4CF', 'cream', 'Zara'),
      lower: colour('Grey flannel trousers', '#A9AAAC', 'grey', 'Massimo Dutti'),
      footwear: colour('Tan suede boots', '#A8875A', 'brown', 'Zara'),
    },
  },
  {
    id: 'winter-turtleneck',
    name: 'Black turtleneck',
    occasion: 'Winter',
    tones: ['black', 'grey'],
    why: 'A black merino turtleneck and black wool trousers under a grey overcoat: sharp and warm',
    colours: {
      outerwear: colour('Grey wool overcoat', '#7F8185', 'grey', 'Massimo Dutti'),
      upper: colour('Black merino turtleneck', '#1C1C1C', 'black', 'Uniqlo'),
      lower: colour('Black wool trousers', '#151515', 'black', 'Zara'),
      footwear: colour('Black leather Chelsea boots', '#1C1C1C', 'black', 'Zara'),
    },
  },
  {
    id: 'trek-olive',
    name: 'Trail olive',
    occasion: 'Trek',
    tones: ['olive', 'earth', 'grey'],
    why: 'A sand quick-dry tee under an olive windcheater; charcoal trek pants and trail shoes hide the mud',
    colours: {
      outerwear: colour('Olive windcheater', '#4B4C33', 'olive', 'Decathlon'),
      upper: colour('Sand quick-dry tee', '#C9BBA0', 'beige', 'Decathlon'),
      lower: colour('Charcoal trek pants', '#36383C', 'grey', 'Decathlon'),
      footwear: colour('Charcoal trail shoes', '#3A3C40', 'grey', 'Decathlon'),
    },
  },
  {
    id: 'trek-rust',
    name: 'Rust trail',
    occasion: 'Trek',
    tones: ['earth', 'black', 'grey'],
    why: 'A rust quick-dry tee stays visible on the trail; a charcoal fleece, black trek pants and trail shoes',
    colours: {
      outerwear: colour('Charcoal fleece', '#36383C', 'grey', 'Decathlon'),
      upper: colour('Rust quick-dry tee', '#B5653F', 'orange', 'Decathlon'),
      lower: colour('Black trek pants', '#1C1C1C', 'black', 'Decathlon'),
      footwear: colour('Black trail shoes', '#1C1C1C', 'black', 'Decathlon'),
    },
  },
  {
    id: 'interview-navy',
    name: 'Interview navy',
    occasion: 'Interview',
    tones: ['blue', 'grey'],
    why: 'A navy blazer over a sky-blue Oxford and grey wool trousers; mid-brown derbies in their tone',
    colours: {
      outerwear: colour('Navy blazer', '#1E2840', 'navy', 'Massimo Dutti'),
      upper: colour('Sky-blue Oxford shirt', '#BCD0E6', 'blue', 'Uniqlo'),
      lower: colour('Grey wool trousers', '#7F8185', 'grey', 'Mango'),
      footwear: colour('Mid-brown leather derbies', '#7A5A40', 'brown', 'Louis Philippe'),
    },
  },
]
