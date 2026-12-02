/**
 * Colour combinations for the owner's build, shown under Dressing your build on the Stylist page:
 * one colour each for outerwear, the upper and lower body and footwear, as hex codes to shop or
 * prompt with.
 *
 * Every palette is picked to pass the stylist's own colour and proportion rules
 * (stylist/scoring.ts), so keep them in step when those change:
 *   - at most one accent colour on neutrals (blue bottoms count as denim, a neutral);
 *   - the top a step lighter than the bottoms (lightness 0.2 to 0.55 apart), which lifts the eye
 *     to the shoulders without a hard break at the waist, and never a dark top over light bottoms;
 *   - the outerwear a step darker than the top (0.25 or more), so it opens into a vertical column;
 *   - shoes within 0.25 of the bottoms (ideally 0.12), so the leg reads as one long line, and
 *     never brown shoes under black;
 *   - evening palettes deep and dark overall.
 * Lightness is CIE L* scaled to 0–1, as in stylist/garment.ts.
 *
 * Each colour names a brand the owner shops (Zara, H&M, Uniqlo, Rare Rabbit, Jockey, Mango, and for
 * gym and running gear Decathlon, Nike, Adidas and PUMA) that sells that kind of piece in that kind
 * of shade: inspiration for where to look, not a product.
 * The hex approximates the shade; check the real one in the product photos.
 */
import type { ColorFamily } from '../model/schema.ts'
import { lightness } from '../stylist/garment.ts'

export const PALETTE_SLOTS = ['outerwear', 'upper', 'lower', 'footwear'] as const
export type PaletteSlot = (typeof PALETTE_SLOTS)[number]

export type PaletteBrand =
  | 'Zara'
  | 'H&M'
  | 'Uniqlo'
  | 'Rare Rabbit'
  | 'Jockey'
  | 'Mango'
  | 'Decathlon'
  | 'Nike'
  | 'Adidas'
  | 'PUMA'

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
  'grey',
  'earth',
] as const
export type PaletteTone = (typeof PALETTE_TONES)[number]

export const PALETTE_TONE_LABELS: Record<PaletteTone, string> = {
  red: 'Red',
  maroon: 'Maroon',
  yellow: 'Butter yellow',
  lavender: 'Lavender',
  pink: 'Pink',
  'off-white': 'Off-white',
  blue: 'Blues',
  black: 'Blacks',
  olive: 'Olive greens',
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
  'Resort',
  'Date night',
  'Evening',
  'Party',
  'Gym',
  'Running',
] as const
export type PaletteOccasion = (typeof PALETTE_OCCASIONS)[number]

export type ColourPalette = {
  id: string
  name: string
  occasion: PaletteOccasion
  tones: readonly PaletteTone[]
  /** Why it works on the build, in one line. */
  why: string
  colours: Record<PaletteSlot, PaletteColour>
}

/** The shoe colours a palette can be browsed by, read off its footwear. */
export const FOOTWEAR_SHADES = ['white', 'stone', 'tan', 'brown', 'black', 'grey', 'navy'] as const
export type FootwearShade = (typeof FOOTWEAR_SHADES)[number]

export const FOOTWEAR_SHADE_LABELS: Record<FootwearShade, string> = {
  white: 'White',
  stone: 'Stone and sand',
  tan: 'Tan, camel and taupe',
  brown: 'Brown',
  black: 'Black',
  grey: 'Grey',
  navy: 'Navy',
}

/**
 * White and off-white shoes by colour or a very light shade; beige and brown split by lightness
 * into stone and sand (light), tan, camel and taupe (mid) and brown (dark).
 */
export function footwearShade(palette: ColourPalette): FootwearShade {
  const { family, hex } = palette.colours.footwear
  const value = lightness(hex) ?? 0.5
  if (family === 'white' || family === 'cream' || value >= 0.85) return 'white'
  if (family === 'beige' || family === 'brown') {
    if (value >= 0.6) return 'stone'
    return value >= 0.4 ? 'tan' : 'brown'
  }
  if (family === 'navy' || family === 'blue') return 'navy'
  return family === 'black' ? 'black' : 'grey'
}

const colour = (
  name: string,
  hex: string,
  family: ColorFamily,
  brand: PaletteBrand,
): PaletteColour => ({ name, hex, family, brand })

/** Strongest and most versatile first: the page shows the first few. */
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
]
