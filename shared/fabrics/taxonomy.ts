/**
 * The fabric taxonomy: what a piece is made of (its fibres, and how they're blended) and how the
 * cloth is made (its textile: Oxford, denim, jersey, dry-fit…). Each textile carries its traits
 * and what it does for the owner's build worn on top or below; the brief behind those effects is
 * in fabric-map.ts.
 */
import type { Season } from '../model/schema.ts'

// ---------------------------------------------------------------------------------------------
// Fibres and blends

export const FIBRES = [
  'cotton',
  'linen',
  'hemp',
  'wool',
  'cashmere',
  'silk',
  'viscose',
  'modal',
  'lyocell',
  'polyester',
  'nylon',
  'acrylic',
  'elastane',
  'leather',
  'suede',
  'synthetic',
] as const
export type Fibre = (typeof FIBRES)[number]

export type FibreClass = 'plant' | 'animal' | 'cellulosic' | 'synthetic' | 'stretch' | 'hide'

export const FIBRE_CLASSES: Record<Fibre, FibreClass> = {
  cotton: 'plant',
  linen: 'plant',
  hemp: 'plant',
  wool: 'animal',
  cashmere: 'animal',
  silk: 'animal',
  viscose: 'cellulosic',
  modal: 'cellulosic',
  lyocell: 'cellulosic',
  polyester: 'synthetic',
  nylon: 'synthetic',
  acrylic: 'synthetic',
  synthetic: 'synthetic',
  elastane: 'stretch',
  leather: 'hide',
  suede: 'hide',
}

/** Names on labels and in notes, mapped to a fibre. */
export const FIBRE_ALIASES: Record<string, Fibre> = {
  cotton: 'cotton',
  linen: 'linen',
  hemp: 'hemp',
  wool: 'wool',
  merino: 'wool',
  cashmere: 'cashmere',
  silk: 'silk',
  viscose: 'viscose',
  rayon: 'viscose',
  modal: 'modal',
  lyocell: 'lyocell',
  tencel: 'lyocell',
  polyester: 'polyester',
  nylon: 'nylon',
  polyamide: 'nylon',
  acrylic: 'acrylic',
  elastane: 'elastane',
  spandex: 'elastane',
  lycra: 'elastane',
  polyurethane: 'synthetic',
  synthetic: 'synthetic',
  mesh: 'polyester',
  leather: 'leather',
  suede: 'suede',
  'faux leather': 'synthetic',
  'faux suede': 'synthetic',
  denim: 'cotton',
}

/** How the fibres are combined: the "blends of different kinds". */
export const BLENDS = [
  'pure',
  'natural-blend',
  'stretch',
  'natural-synthetic',
  'cellulosic',
  'synthetic',
  'hide',
] as const
export type Blend = (typeof BLENDS)[number]

export const BLEND_LABELS: Record<Blend, string> = {
  pure: 'Pure natural fibre',
  'natural-blend': 'Natural blend',
  stretch: 'Natural with stretch',
  'natural-synthetic': 'Natural–synthetic blend',
  cellulosic: 'Viscose, modal or lyocell',
  synthetic: 'Synthetic',
  hide: 'Leather or suede',
}

export type FibreShare = { fibre: Fibre; share: number }

// ---------------------------------------------------------------------------------------------
// Textiles

export const TEXTILES = [
  'poplin',
  'oxford',
  'linen',
  'seersucker',
  'dobby',
  'fluid',
  'satin',
  'flannel',
  'twill',
  'denim',
  'corduroy',
  'suiting',
  'canvas',
  'shell',
  'leather',
  'suede',
  'jersey',
  'pique',
  'rib',
  'waffle',
  'fine-knit',
  'heavy-knit',
  'open-knit',
  'fleece',
  'performance',
] as const
export type Textile = (typeof TEXTILES)[number]

export type FabricWeight = 'light' | 'mid' | 'heavy'

/** What a textile does on the owner's build, worn on top or below. */
export type BodyEffect = { score: number; text: string }

export type TextileTraits = {
  label: string
  /** For sentences: "Oxford cloth", "chino twill". */
  noun: string
  kind: 'woven' | 'knit' | 'hide'
  weight: FabricWeight
  /** 0 drapes or collapses, 1 holds a soft shape, 2 crisp and structured. */
  structure: 0 | 1 | 2
  /** 0 stands off the body, 2 follows every contour. */
  cling: 0 | 1 | 2
  /** 0 matte, 2 glossy. */
  sheen: 0 | 1 | 2
  /** 0 flat, 2 pronounced surface (pucker, waffle, open knit, wales). */
  texture: 0 | 1 | 2
  /** 0..1: how freely air moves through it. */
  breathability: number
  climate: 'hot' | 'any' | 'cold'
  /** 0 gym, 1 lounge, 2 casual, 3 smart, 4 dressy. */
  dress: number
  /** Worn as a top or layer. */
  upper: BodyEffect
  /** Worn as bottoms; absent for cloth that doesn't make trousers. */
  lower?: BodyEffect
}

export const TEXTILE_TRAITS: Record<Textile, TextileTraits> = {
  poplin: {
    label: 'Poplin',
    noun: 'poplin',
    kind: 'woven',
    weight: 'light',
    structure: 1,
    cling: 0,
    sheen: 0,
    texture: 0,
    breathability: 0.65,
    climate: 'any',
    dress: 3,
    upper: { score: 0.2, text: 'Crisp poplin keeps a clean line over the chest' },
  },
  oxford: {
    label: 'Oxford cloth',
    noun: 'Oxford cloth',
    kind: 'woven',
    weight: 'mid',
    structure: 2,
    cling: 0,
    sheen: 0,
    texture: 1,
    breathability: 0.6,
    climate: 'any',
    dress: 3,
    upper: {
      score: 0.4,
      text: 'Oxford cloth has body: it holds the shoulders and stands off the midsection',
    },
  },
  linen: {
    label: 'Linen',
    noun: 'linen',
    kind: 'woven',
    weight: 'light',
    structure: 1,
    cling: 0,
    sheen: 0,
    texture: 1,
    breathability: 1,
    climate: 'hot',
    dress: 2,
    upper: {
      score: 0.3,
      text: 'Linen stands away from the body and breathes, and its slubs add texture up top',
    },
    lower: {
      score: 0.15,
      text: 'Linen trousers hang loose and cool, and the crease keeps a vertical line',
    },
  },
  seersucker: {
    label: 'Seersucker',
    noun: 'seersucker',
    kind: 'woven',
    weight: 'light',
    structure: 1,
    cling: 0,
    sheen: 0,
    texture: 2,
    breathability: 0.95,
    climate: 'hot',
    dress: 2,
    upper: {
      score: 0.35,
      text: 'The pucker of seersucker holds it off the skin and hides softness',
    },
    lower: { score: 0, text: 'Seersucker below keeps it cool, though the texture draws the eye' },
  },
  dobby: {
    label: 'Textured weave',
    noun: 'textured weave',
    kind: 'woven',
    weight: 'mid',
    structure: 1,
    cling: 0,
    sheen: 0,
    texture: 2,
    breathability: 0.6,
    climate: 'any',
    dress: 3,
    upper: {
      score: 0.35,
      text: 'A textured weave adds visual breadth up top and blurs the midsection',
    },
    lower: { score: 0.05, text: 'A subtle weave keeps trousers interesting without bulk' },
  },
  fluid: {
    label: 'Viscose and rayon',
    noun: 'fluid viscose',
    kind: 'woven',
    weight: 'light',
    structure: 0,
    cling: 2,
    sheen: 1,
    texture: 0,
    breathability: 0.7,
    climate: 'hot',
    dress: 3,
    upper: {
      score: -0.3,
      text: 'Fluid viscose drapes onto the body and outlines the midsection: wear it loose',
    },
    lower: { score: 0.1, text: 'Fluid trousers drape in one long line' },
  },
  satin: {
    label: 'Satin',
    noun: 'satin',
    kind: 'woven',
    weight: 'light',
    structure: 0,
    cling: 2,
    sheen: 2,
    texture: 0,
    breathability: 0.35,
    climate: 'any',
    dress: 4,
    upper: {
      score: -0.4,
      text: 'The shine of satin catches every curve: keep it dark, loose and for the evening',
    },
    lower: { score: -0.5, text: 'Shine below the waist widens the hips' },
  },
  flannel: {
    label: 'Flannel',
    noun: 'brushed flannel',
    kind: 'woven',
    weight: 'mid',
    structure: 1,
    cling: 0,
    sheen: 0,
    texture: 1,
    breathability: 0.4,
    climate: 'cold',
    dress: 2,
    upper: { score: 0.25, text: 'Brushed flannel adds bulk up top: broader shoulders, soft edges' },
    lower: { score: 0.1, text: 'Flannel trousers hang soft and warm' },
  },
  twill: {
    label: 'Twill',
    noun: 'twill',
    kind: 'woven',
    weight: 'mid',
    structure: 2,
    cling: 0,
    sheen: 0,
    texture: 0,
    breathability: 0.5,
    climate: 'any',
    dress: 3,
    upper: { score: 0.35, text: 'Twill has the structure to square the shoulders' },
    lower: { score: 0.35, text: 'Chino twill holds a crisp, straight leg' },
  },
  denim: {
    label: 'Denim',
    noun: 'denim',
    kind: 'woven',
    weight: 'heavy',
    structure: 2,
    cling: 0,
    sheen: 0,
    texture: 1,
    breathability: 0.4,
    climate: 'any',
    dress: 2,
    upper: { score: 0.3, text: 'The weight of denim builds the shoulder line' },
    lower: { score: 0.35, text: 'Denim has the body to hang straight and hold the leg line' },
  },
  corduroy: {
    label: 'Corduroy',
    noun: 'corduroy',
    kind: 'woven',
    weight: 'heavy',
    structure: 1,
    cling: 0,
    sheen: 0,
    texture: 2,
    breathability: 0.35,
    climate: 'cold',
    dress: 2,
    upper: { score: 0.3, text: 'The vertical wales of corduroy add texture and an upright line' },
    lower: { score: -0.05, text: 'Cord adds bulk at the thigh, though the wales run vertical' },
  },
  suiting: {
    label: 'Wool suiting',
    noun: 'wool suiting',
    kind: 'woven',
    weight: 'mid',
    structure: 2,
    cling: 0,
    sheen: 0,
    texture: 0,
    breathability: 0.45,
    climate: 'any',
    dress: 4,
    upper: { score: 0.45, text: 'Tailoring cloth holds a sharp shoulder line' },
    lower: {
      score: 0.5,
      text: 'Wool suiting falls in a clean line from hip to hem: the longest-looking leg',
    },
  },
  canvas: {
    label: 'Canvas',
    noun: 'canvas',
    kind: 'woven',
    weight: 'heavy',
    structure: 2,
    cling: 0,
    sheen: 0,
    texture: 1,
    breathability: 0.45,
    climate: 'any',
    dress: 1.5,
    upper: { score: 0.3, text: 'Canvas holds its shape and squares the shoulders' },
    lower: { score: -0.15, text: 'Heavy canvas and cargo pockets add bulk at the thigh' },
  },
  shell: {
    label: 'Nylon shell',
    noun: 'technical shell',
    kind: 'woven',
    weight: 'mid',
    structure: 1,
    cling: 0,
    sheen: 1,
    texture: 0,
    breathability: 0.3,
    climate: 'any',
    dress: 1.5,
    upper: { score: 0.15, text: 'A crisp shell adds volume at the shoulders' },
    lower: { score: -0.2, text: 'Nylon trousers swish and puff out at the thigh' },
  },
  leather: {
    label: 'Leather',
    noun: 'leather',
    kind: 'hide',
    weight: 'heavy',
    structure: 2,
    cling: 0,
    sheen: 1,
    texture: 0,
    breathability: 0.15,
    climate: 'cold',
    dress: 3,
    upper: { score: 0.45, text: 'Leather holds a sharp, broad shoulder line' },
    lower: { score: -0.4, text: 'Leather trousers cling and shine below the waist' },
  },
  suede: {
    label: 'Suede',
    noun: 'suede',
    kind: 'hide',
    weight: 'heavy',
    structure: 1,
    cling: 0,
    sheen: 0,
    texture: 1,
    breathability: 0.2,
    climate: 'cold',
    dress: 3,
    upper: { score: 0.35, text: 'The soft nap of suede adds richness and holds the shoulders' },
    lower: { score: -0.3, text: 'Suede trousers add weight below the waist' },
  },
  jersey: {
    label: 'Jersey',
    noun: 'cotton jersey',
    kind: 'knit',
    weight: 'light',
    structure: 0,
    cling: 1,
    sheen: 0,
    texture: 0,
    breathability: 0.6,
    climate: 'any',
    dress: 2,
    upper: {
      score: -0.1,
      text: 'Plain jersey follows the body, so a heavier tee or an open layer keeps the chest clean',
    },
    lower: { score: -0.3, text: 'Jersey shorts and lounge pants sag and cling' },
  },
  pique: {
    label: 'Piqué',
    noun: 'piqué',
    kind: 'knit',
    weight: 'mid',
    structure: 1,
    cling: 0,
    sheen: 0,
    texture: 1,
    breathability: 0.7,
    climate: 'any',
    dress: 2.5,
    upper: { score: 0.3, text: 'Piqué has body and a fine texture, so it holds the chest line' },
  },
  rib: {
    label: 'Rib knit',
    noun: 'rib knit',
    kind: 'knit',
    weight: 'light',
    structure: 0,
    cling: 2,
    sheen: 0,
    texture: 1,
    breathability: 0.55,
    climate: 'any',
    dress: 2.5,
    upper: { score: -0.3, text: 'Rib knit stretches over the body and outlines the midsection' },
  },
  waffle: {
    label: 'Waffle knit',
    noun: 'waffle knit',
    kind: 'knit',
    weight: 'mid',
    structure: 1,
    cling: 0,
    sheen: 0,
    texture: 2,
    breathability: 0.6,
    climate: 'any',
    dress: 2,
    upper: { score: 0.25, text: 'Waffle texture stands off the body and adds depth to the chest' },
  },
  'fine-knit': {
    label: 'Fine knit',
    noun: 'fine knit',
    kind: 'knit',
    weight: 'mid',
    structure: 1,
    cling: 1,
    sheen: 0,
    texture: 0,
    breathability: 0.5,
    climate: 'any',
    dress: 3,
    upper: {
      score: 0.15,
      text: 'A fine knit skims rather than clings when the fit has ease, and reads polished',
    },
  },
  'heavy-knit': {
    label: 'Chunky knit',
    noun: 'chunky knit',
    kind: 'knit',
    weight: 'heavy',
    structure: 1,
    cling: 0,
    sheen: 0,
    texture: 2,
    breathability: 0.35,
    climate: 'cold',
    dress: 2,
    upper: {
      score: 0.25,
      text: 'A textured knit adds breadth across the chest and hides softness',
    },
  },
  'open-knit': {
    label: 'Open knit',
    noun: 'open knit',
    kind: 'knit',
    weight: 'light',
    structure: 1,
    cling: 0,
    sheen: 0,
    texture: 2,
    breathability: 0.9,
    climate: 'hot',
    dress: 2,
    upper: { score: 0.35, text: 'Open knit stands off the body, breathes and adds texture up top' },
  },
  fleece: {
    label: 'Fleece and terry',
    noun: 'fleece',
    kind: 'knit',
    weight: 'heavy',
    structure: 1,
    cling: 0,
    sheen: 0,
    texture: 0,
    breathability: 0.35,
    climate: 'cold',
    dress: 1,
    upper: {
      score: 0,
      text: 'Fleece adds bulk all over: a boxy sweatshirt squares the shoulders, a baggy one swamps them',
    },
    lower: { score: -0.3, text: 'Fleece joggers bunch at the cuff and shorten the leg' },
  },
  performance: {
    label: 'Dry-fit and mesh',
    noun: 'dry-fit',
    kind: 'knit',
    weight: 'light',
    structure: 0,
    cling: 2,
    sheen: 1,
    texture: 0,
    breathability: 0.8,
    climate: 'any',
    dress: 0,
    upper: { score: -0.4, text: 'Dry-fit is thin and slick: it clings and reads gym' },
    lower: { score: -0.35, text: 'Slick track fabric clings at the thigh and reads gym' },
  },
}

/**
 * What each cloth is worn as, when and where, in plain words: what it usually makes (for cloth the
 * owner has no piece in yet), the seasons it suits (by the curation guide's season table, fabric
 * first: breathable cloth through the heat, nothing slow-drying or water-shy in the monsoon) and
 * the occasions it dresses for, in the stylist's occasion words.
 */
export type TextileWear = { uses: string; seasons: readonly Season[]; occasions: string }

export const TEXTILE_WEAR: Record<Textile, TextileWear> = {
  poplin: {
    uses: 'Dress shirts',
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    occasions: 'Office, smart casual, events',
  },
  oxford: {
    uses: 'Button-down shirts',
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    occasions: 'Office, smart casual, weekend',
  },
  linen: {
    uses: 'Summer shirts and trousers',
    seasons: ['spring', 'summer', 'monsoon', 'autumn'],
    occasions: 'Weekend, beach, smart casual',
  },
  seersucker: {
    uses: 'Summer shirts and shorts',
    seasons: ['spring', 'summer', 'monsoon', 'autumn'],
    occasions: 'Beach, weekend, travel',
  },
  dobby: {
    uses: 'Textured shirts',
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    occasions: 'Smart casual, date night',
  },
  fluid: {
    uses: 'Drapey shirts',
    seasons: ['spring', 'summer', 'autumn'],
    occasions: 'Date night, party, resort',
  },
  satin: {
    uses: 'Evening shirts',
    seasons: ['spring', 'autumn', 'winter'],
    occasions: 'Party, evenings',
  },
  flannel: {
    uses: 'Winter shirts and overshirts',
    seasons: ['autumn', 'winter'],
    occasions: 'Weekend, travel',
  },
  twill: {
    uses: 'Chinos',
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    occasions: 'Office, smart casual, weekend',
  },
  denim: {
    uses: 'Jeans and jackets',
    seasons: ['spring', 'autumn', 'winter'],
    occasions: 'Everyday, weekend, street',
  },
  corduroy: {
    uses: 'Trousers and overshirts',
    seasons: ['autumn', 'winter'],
    occasions: 'Weekend, smart casual',
  },
  suiting: {
    uses: 'Suits and trousers',
    seasons: ['autumn', 'winter'],
    occasions: 'Office, weddings, events',
  },
  canvas: {
    uses: 'Sneakers, cargos and bags',
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    occasions: 'Everyday, travel, street',
  },
  shell: {
    uses: 'Rain and wind jackets',
    seasons: ['monsoon', 'autumn', 'winter'],
    occasions: 'Travel, trek, rain',
  },
  leather: {
    uses: 'Shoes, belts and jackets',
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    occasions: 'Everyday, office, evenings',
  },
  suede: {
    uses: 'Shoes and jackets',
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    occasions: 'Smart casual, date night, weekend',
  },
  jersey: {
    uses: 'T-shirts',
    seasons: ['spring', 'summer', 'monsoon', 'autumn', 'winter'],
    occasions: 'Everyday, weekend, street',
  },
  pique: {
    uses: 'Polos',
    seasons: ['spring', 'summer', 'monsoon', 'autumn', 'winter'],
    occasions: 'Everyday, smart casual, weekend',
  },
  rib: {
    uses: 'Fitted tees and tanks',
    seasons: ['spring', 'summer', 'monsoon', 'autumn', 'winter'],
    occasions: 'Everyday, date night',
  },
  waffle: {
    uses: 'Long-sleeve tees',
    seasons: ['spring', 'autumn', 'winter'],
    occasions: 'Weekend, lounge, travel',
  },
  'fine-knit': {
    uses: 'Light sweaters and knit polos',
    seasons: ['spring', 'autumn', 'winter'],
    occasions: 'Smart casual, office, date night',
  },
  'heavy-knit': {
    uses: 'Chunky sweaters',
    seasons: ['autumn', 'winter'],
    occasions: 'Weekend, travel',
  },
  'open-knit': {
    uses: 'Summer knit polos',
    seasons: ['spring', 'summer', 'autumn'],
    occasions: 'Beach, resort, date night',
  },
  fleece: {
    uses: 'Hoodies and sweatpants',
    seasons: ['spring', 'autumn', 'winter'],
    occasions: 'Lounge, travel, gym',
  },
  performance: {
    uses: 'Gym and running wear',
    seasons: ['spring', 'summer', 'monsoon', 'autumn', 'winter'],
    occasions: 'Gym, running, sport',
  },
}

/** Other names for textiles, for the "Fabric" attribute. */
export const TEXTILE_ALIASES: Record<string, Textile> = {
  'dry-fit': 'performance',
  'dri-fit': 'performance',
  'dry fit': 'performance',
  'quick-dry': 'performance',
  technical: 'performance',
  piqué: 'pique',
  chino: 'twill',
  chinos: 'twill',
  drill: 'twill',
  terry: 'fleece',
  'french terry': 'fleece',
  sweatshirt: 'fleece',
  viscose: 'fluid',
  rayon: 'fluid',
  crepe: 'fluid',
  cord: 'corduroy',
  ripstop: 'canvas',
  nylon: 'shell',
  wool: 'suiting',
  knit: 'fine-knit',
  'chunky knit': 'heavy-knit',
  crochet: 'open-knit',
  textured: 'dobby',
  jacquard: 'dobby',
}
