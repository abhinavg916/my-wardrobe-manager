/**
 * Colour combinations for the owner's build, shown under Dressing your build on the Stylist page:
 * one colour each for outerwear, the upper and lower body and footwear, as hex codes to shop or
 * prompt with.
 *
 * Every palette is picked to pass the stylist's own colour and proportion rules
 * (stylist/scoring.ts), so keep them in step when those change:
 *   - at most one accent colour on neutrals (blue bottoms count as denim, a neutral);
 *   - the top a step lighter than the bottoms (lightness 0.2 or more apart), which lifts the eye
 *     to the shoulders, and never a dark top over light bottoms;
 *   - the outerwear a step darker than the top (0.25 or more), so it opens into a vertical column;
 *   - shoes within 0.25 of the bottoms (ideally 0.12), so the leg reads as one long line, and
 *     never brown shoes under black;
 *   - evening palettes deep and dark overall.
 * Lightness is CIE L* scaled to 0–1, as in stylist/garment.ts.
 */
import type { ColorFamily } from '../model/schema.ts'

export const PALETTE_SLOTS = ['outerwear', 'upper', 'lower', 'footwear'] as const
export type PaletteSlot = (typeof PALETTE_SLOTS)[number]

export type PaletteColour = {
  /** The piece in this colour: "Navy overshirt". */
  name: string
  hex: string
  family: ColorFamily
}

export type ColourPalette = {
  id: string
  name: string
  /** When to wear it: "Everyday", "Resort", "Evening"… */
  occasion: string
  /** Why it works on the build, in one line. */
  why: string
  colours: Record<PaletteSlot, PaletteColour>
}

/** Strongest and most versatile first: the page shows the first few. */
export const COLOUR_PALETTES: readonly ColourPalette[] = [
  {
    id: 'navy-taupe',
    name: 'Navy and taupe',
    occasion: 'Everyday',
    why: 'A navy layer open over white frames the chest; taupe runs into tan shoes for one leg line',
    colours: {
      outerwear: { name: 'Navy overshirt', hex: '#1F2A44', family: 'navy' },
      upper: { name: 'White tee', hex: '#F4F3EF', family: 'white' },
      lower: { name: 'Taupe chinos', hex: '#8E8170', family: 'beige' },
      footwear: { name: 'Tan suede loafers', hex: '#8A6E55', family: 'brown' },
    },
  },
  {
    id: 'resort-sand',
    name: 'Resort sand',
    occasion: 'Resort',
    why: 'White over sand linen keeps the heat off; sand loafers carry the trousers down',
    colours: {
      outerwear: { name: 'Olive linen shirt, open', hex: '#6B6A48', family: 'olive' },
      upper: { name: 'White tee', hex: '#F4F3EF', family: 'white' },
      lower: { name: 'Sand linen trousers', hex: '#C2AE8A', family: 'beige' },
      footwear: { name: 'Sand suede loafers', hex: '#B39C79', family: 'beige' },
    },
  },
  {
    id: 'night-monochrome',
    name: 'Night monochrome',
    occasion: 'Evening',
    why: 'A deep, dark palette; the charcoal knit sits a step lighter than black below',
    colours: {
      outerwear: { name: 'Black overshirt', hex: '#141414', family: 'black' },
      upper: { name: 'Charcoal knit polo', hex: '#4A4A4D', family: 'grey' },
      lower: { name: 'Black wool trousers', hex: '#151515', family: 'black' },
      footwear: { name: 'Black Chelsea boots', hex: '#121212', family: 'black' },
    },
  },
  {
    id: 'olive-sand',
    name: 'Olive and sand',
    occasion: 'Weekend',
    why: 'An earthy, warm mix: cream up top, sand below, tan suede to finish the leg',
    colours: {
      outerwear: { name: 'Olive overshirt', hex: '#5B5B3C', family: 'olive' },
      upper: { name: 'Cream tee', hex: '#EFE8D8', family: 'cream' },
      lower: { name: 'Sand chinos', hex: '#BBA684', family: 'beige' },
      footwear: { name: 'Tan suede sneakers', hex: '#A88B67', family: 'brown' },
    },
  },
  {
    id: 'chocolate-ecru',
    name: 'Chocolate and ecru',
    occasion: 'Date night',
    why: 'A warm, quiet palette: ecru knit lifts the shoulders, taupe and suede stay in one tone',
    colours: {
      outerwear: { name: 'Chocolate suede jacket', hex: '#4A3426', family: 'brown' },
      upper: { name: 'Ecru knit polo', hex: '#EAE3D2', family: 'cream' },
      lower: { name: 'Taupe pleated chinos', hex: '#7D7468', family: 'beige' },
      footwear: { name: 'Taupe suede loafers', hex: '#7A6A5A', family: 'brown' },
    },
  },
  {
    id: 'sky-charcoal',
    name: 'Sky and charcoal',
    occasion: 'Smart casual',
    why: 'One accent: a sky-blue Oxford between charcoal and grey, with charcoal suede below',
    colours: {
      outerwear: { name: 'Charcoal overshirt', hex: '#3B3D42', family: 'grey' },
      upper: { name: 'Sky-blue Oxford shirt', hex: '#BFD0E3', family: 'blue' },
      lower: { name: 'Grey wool trousers', hex: '#7F8185', family: 'grey' },
      footwear: { name: 'Charcoal suede derbies', hex: '#67676B', family: 'grey' },
    },
  },
  {
    id: 'light-denim',
    name: 'Light denim',
    occasion: 'Street',
    why: 'Light-wash jeans a step under a white tee; stone sneakers keep the ankle unbroken',
    colours: {
      outerwear: { name: 'Olive field jacket', hex: '#5E5D3F', family: 'olive' },
      upper: { name: 'White tee', hex: '#F4F3EF', family: 'white' },
      lower: { name: 'Light-wash jeans', hex: '#8FA5C0', family: 'blue' },
      footwear: { name: 'Stone sneakers', hex: '#CFC8BA', family: 'beige' },
    },
  },
  {
    id: 'sage-stone',
    name: 'Sage and stone',
    occasion: 'Resort',
    why: 'Sage as the one accent, open over white; stone drawstrings and espadrilles below',
    colours: {
      outerwear: { name: 'Sage linen shirt, open', hex: '#8E9C80', family: 'green' },
      upper: { name: 'White tee', hex: '#F4F3EF', family: 'white' },
      lower: { name: 'Stone drawstring trousers', hex: '#BFB39B', family: 'beige' },
      footwear: { name: 'Stone espadrilles', hex: '#C9BCA3', family: 'beige' },
    },
  },
  {
    id: 'rust-navy',
    name: 'Rust and navy',
    occasion: 'Weekend',
    why: 'A rust knit as the one accent over navy linen; dark brown loafers match the trousers',
    colours: {
      outerwear: { name: 'Chocolate overshirt', hex: '#3E2D24', family: 'brown' },
      upper: { name: 'Rust knit polo', hex: '#B5653F', family: 'orange' },
      lower: { name: 'Navy linen trousers', hex: '#1F2A44', family: 'navy' },
      footwear: { name: 'Dark brown loafers', hex: '#33261F', family: 'brown' },
    },
  },
  {
    id: 'navy-night',
    name: 'Navy night',
    occasion: 'Party',
    why: 'Deep navy and black for the evening, a grey knit as the lighter step up top',
    colours: {
      outerwear: { name: 'Navy bomber', hex: '#1C2438', family: 'navy' },
      upper: { name: 'Grey marl knit tee', hex: '#5C5E63', family: 'grey' },
      lower: { name: 'Black jeans', hex: '#1A1A1C', family: 'black' },
      footwear: { name: 'Black leather sneakers', hex: '#161616', family: 'black' },
    },
  },
]
