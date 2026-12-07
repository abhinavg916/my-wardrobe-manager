/**
 * How to wash, dry, iron and condition each textile so it lasts, for the Laundry tab. Written for
 * the owner's conditions: hard water in Indian cities, strong sun that fades darks, monsoon damp,
 * and either a front-loading or a top-loading machine (many Indian top loaders don't heat the
 * water, so their settings say cold tap water).
 *
 * Care follows the textile (how the cloth is made) first, because that decides shrinking,
 * stretching and creasing; fibre notes add what a blend changes (stretch, wool, silk, viscose)
 * and are shown only when the owner's pieces in that cloth contain the fibre. Products are real
 * ones sold in India (checked on BigBasket, Flipkart, Amazon.in, Nykaa and Ubuy in December
 * 2026), in budget and premium picks; premium imports are marked. No prices: they change weekly.
 * Each links to the product pages checked by hand plus Amazon.in and Flipkart searches.
 */
import type { Machine } from './machines.ts'
import type { Fibre, Textile } from './taxonomy.ts'

export { MACHINES } from './machines.ts'
export type { Machine } from './machines.ts'

export const MACHINE_LABELS: Record<Machine, string> = {
  front: 'Front load',
  top: 'Top load',
}

/** How much handling the cloth needs, from the easiest to the most careful. */
export const CARE_LEVELS = ['machine', 'gentle', 'hand', 'specialist'] as const
export type CareLevel = (typeof CARE_LEVELS)[number]

export const CARE_LEVEL_LABELS: Record<CareLevel, string> = {
  machine: 'Machine wash',
  gentle: 'Gentle cycle',
  hand: 'Hand wash',
  specialist: 'No water: specialist care',
}

/** One machine's settings: the programme, the water and the spin. */
export type MachineSettings = { cycle: string; water: string; spin: string }

/** How to run the wash, or nothing for cloth that never goes in water. */
export type WashMethod = Record<Machine, MachineSettings> & {
  /** How long to soak before the wash, or why not to. */
  soak: string
}

export const CARE_NEEDS = [
  'detergent',
  'delicates',
  'conditioner',
  'activewear',
  'stains',
  'leather',
  'suede',
  'sneakers',
] as const
export type CareNeed = (typeof CARE_NEEDS)[number]

export const CARE_NEED_LABELS: Record<CareNeed, string> = {
  detergent: 'Everyday detergent',
  delicates: 'Wool and delicates wash',
  conditioner: 'Fabric conditioner',
  activewear: 'Activewear wash',
  stains: 'Stain and collar pre-treat',
  leather: 'Leather care',
  suede: 'Suede care',
  sneakers: 'Sneaker cleaner',
}

export type ShopLink = { label: string; url: string }

export type CareProduct = {
  name: string
  brand: string
  tier: 'budget' | 'premium'
  /** Only for one kind of machine (the Matic detergents come in front- and top-load versions). */
  machine?: Machine
  note?: string
  /** Product pages checked by hand, product id only (no order or tracking parameters). */
  pages?: readonly ShopLink[]
  /** What to search the shops for, when the name says how to use it rather than what it is. */
  query?: string
}

const page = (label: string, url: string): ShopLink => ({ label, url })

export const CARE_PRODUCTS: Record<CareNeed, readonly CareProduct[]> = {
  detergent: [
    {
      brand: 'Ariel',
      name: 'Matic Liquid Front Load',
      tier: 'budget',
      machine: 'front',
      pages: [
        page(
          'Flipkart',
          'https://www.flipkart.com/ariel-front-load-liquid-detergent/p/itme132d534f1f0b',
        ),
        page(
          'BigBasket',
          'https://www.bigbasket.com/pd/1214200/ariel-matic-liquid-front-load-2-x-1-l/',
        ),
      ],
    },
    {
      brand: 'Surf Excel',
      name: 'Matic Liquid Front Load',
      tier: 'budget',
      machine: 'front',
      pages: [
        page(
          'Flipkart',
          'https://www.flipkart.com/surf-excel-matic-front-load-fresh-liquid-detergent/p/itmfcxre7fjb6hff',
        ),
        page(
          'BigBasket',
          'https://www.bigbasket.com/pd/40077762/surf-excel-liquid-detergent-matic-front-load-1-l/',
        ),
      ],
    },
    {
      brand: 'Surf Excel',
      name: 'Matic Liquid Top Load',
      tier: 'budget',
      machine: 'top',
      pages: [
        page(
          'Flipkart',
          'https://www.flipkart.com/surf-matic-top-load-liquid-detergent-1000ml-fresh/p/itm2925eefee2b37',
        ),
        page(
          'BigBasket',
          'https://www.bigbasket.com/pd/40077760/surf-excel-liquid-detergent-matic-top-load-1-ltr/',
        ),
      ],
    },
    {
      brand: 'Ariel',
      name: 'Matic Liquid Top & Front Load',
      tier: 'budget',
      machine: 'top',
      pages: [
        page(
          'BigBasket',
          'https://www.bigbasket.com/pd/40189424/ariel-matic-liquid-detergent-15-l',
        ),
      ],
    },
    {
      brand: 'Biokleen',
      name: 'Laundry Liquid',
      tier: 'premium',
      note: 'Imported, plant-based and low-suds, so it suits either machine',
      pages: [
        page(
          'Ubuy',
          'https://www.ubuy.co.in/product/KNY5K0LG-biokleen-laundry-detergent-liquid-eco-friendly-non-toxic-plant-based-no-artificial-fragrance-colors',
        ),
      ],
    },
  ],
  delicates: [
    {
      brand: 'Godrej Ezee',
      name: 'Liquid Detergent for Winterwear',
      tier: 'budget',
      note: 'Woolmark certified',
      pages: [
        page(
          'BigBasket',
          'https://www.bigbasket.com/pd/40006995/godrej-ezee-liquid-detergent-for-winterwear-500-g',
        ),
      ],
    },
    {
      brand: 'Woolite',
      name: 'Delicates',
      tier: 'premium',
      note: 'Imported',
      pages: [
        page(
          'Ubuy',
          'https://www.ubuy.co.in/product/5MQ6M6-woolite-delicates-liquid-laundry-detergent-for-machine-and-hand-wash-gentle-care-for-silk-wool-fine-fabrics-50oz',
        ),
      ],
    },
  ],
  conditioner: [
    {
      brand: 'Comfort',
      name: 'After Wash Morning Fresh',
      tier: 'budget',
      pages: [
        page(
          'BigBasket',
          'https://www.bigbasket.com/pd/230745/comfort-after-wash-morning-fresh-fabric-conditioner-860-ml/',
        ),
      ],
    },
    {
      brand: 'Comfort',
      name: 'After Wash Anti-Bacterial',
      tier: 'budget',
      note: 'For the monsoon',
      pages: [
        page(
          'Flipkart',
          'https://www.flipkart.com/comfort-anti-bacterial-action-fabric-conditioner-860ml/p/itm07fcebd317f63',
        ),
        page(
          'BigBasket',
          'https://www.bigbasket.com/pd/285250/comfort-after-wash-anti-bacterial-fabric-conditioner-860-ml',
        ),
      ],
    },
    { brand: 'The Laundress', name: 'Fabric Conditioner', tier: 'premium', note: 'Imported' },
  ],
  activewear: [
    {
      brand: 'Dettol',
      name: 'After Wash Laundry Sanitiser',
      tier: 'budget',
      note: 'In the rinse; or a cup of white vinegar',
    },
    {
      brand: 'The Laundress',
      name: 'Activewear Detergent',
      tier: 'premium',
      note: 'Imported',
      pages: [
        page('The Laundress', 'https://www.thelaundress.com/products/activewear-laundry-detergent'),
      ],
    },
    {
      brand: 'Nikwax',
      name: 'Sports Refresh',
      tier: 'premium',
      note: 'Imported',
      pages: [page('Ubuy', 'https://www.ubuy.co.in/product/F9MGB1OEY-nikwax-sports-refresh')],
    },
  ],
  stains: [
    {
      brand: 'Vanish',
      name: 'Oxi Action liquid',
      tier: 'budget',
      pages: [
        page(
          'BigBasket',
          'https://www.bigbasket.com/pd/40007913/vanish-all-in-one-detergent-booster-bottle-oxi-action-800-ml',
        ),
      ],
    },
    {
      brand: 'Surf Excel',
      name: 'Matic liquid, rubbed in neat',
      tier: 'budget',
      note: 'The detergent you already have',
      query: 'Surf Excel Matic liquid',
    },
  ],
  leather: [
    { brand: 'Cherry Blossom', name: 'Wax shoe polish', tier: 'budget' },
    {
      brand: 'Saphir',
      name: 'Médaille d’Or Rénovateur',
      tier: 'premium',
      note: 'Imported',
      query: 'Saphir Renovateur',
      pages: [page('Bridlen', 'https://bridlen.com/products/renovateur-cream')],
    },
  ],
  suede: [
    { brand: 'Cherry Blossom', name: 'Suede & nubuck brush', tier: 'budget' },
    {
      brand: 'Crep Protect',
      name: 'Rain & stain protector spray',
      tier: 'premium',
      pages: [page('Nykaa Man', 'https://www.nykaaman.com/brands/crep-protect/c/66738')],
    },
    {
      brand: 'Jason Markk',
      name: 'Repel spray',
      tier: 'premium',
      pages: [page('VegNonVeg', 'https://vegnonveg.com/products/54-oz-repel-spray-multi')],
    },
  ],
  sneakers: [
    {
      brand: 'Surf Excel',
      name: 'Matic liquid with a soft brush',
      tier: 'budget',
      note: 'The detergent you already have',
      query: 'Surf Excel Matic liquid',
    },
    {
      brand: 'Crep Protect',
      name: 'Cure cleaning kit',
      tier: 'premium',
      pages: [page('Nykaa Man', 'https://www.nykaaman.com/brands/crep-protect/c/66738')],
    },
    {
      brand: 'Jason Markk',
      name: 'Essential cleaning kit',
      tier: 'premium',
      pages: [
        page('Ubuy', 'https://www.ubuy.co.in/product/4Q10H133K-essential-kit-suede-kit-bundle'),
      ],
    },
  ],
}

export type ShopLinkFor = ShopLink & { search: boolean }

/**
 * Where to buy a product: Amazon.in and Flipkart first (the product page when one was checked,
 * otherwise a search for the product, which never goes stale the way a single listing does),
 * then any other shop whose page was checked.
 */
export function shopLinks(product: CareProduct): ShopLinkFor[] {
  const pages = product.pages ?? []
  const query = encodeURIComponent(product.query ?? `${product.brand} ${product.name}`)
  const searches: Record<string, string> = {
    Amazon: `https://www.amazon.in/s?k=${query}`,
    Flipkart: `https://www.flipkart.com/search?q=${query}`,
  }
  const marketplaces = Object.entries(searches).map(([label, url]) => {
    const checked = pages.find((link) => link.label === label)
    return checked ? { ...checked, search: false } : { label, url, search: true }
  })
  const others = pages
    .filter((link) => !(link.label in searches))
    .map((link) => ({ ...link, search: false }))
  return [...marketplaces, ...others]
}

/** The products for a need that suit the machine, budget first. */
export function productsFor(need: CareNeed, machine: Machine): CareProduct[] {
  return CARE_PRODUCTS[need]
    .filter((product) => !product.machine || product.machine === machine)
    .sort((a, b) => (a.tier === b.tier ? 0 : a.tier === 'budget' ? -1 : 1))
}

/** One thing to use on a cloth and how often: a product the shelf stocks, or a service or tool
 * the shelf doesn't (a dry cleaner, a clothes brush). */
export type CareStep = { need: CareNeed; often: string } | { product: string; often: string }

export const careStepLabel = (step: CareStep) =>
  'need' in step ? CARE_NEED_LABELS[step.need] : step.product

/** The products a cloth needs from the shelf, most important first. */
export const careNeeds = (care: FabricCare): CareNeed[] =>
  care.routine.flatMap((step) => ('need' in step ? [step.need] : []))

export type FabricCare = {
  level: CareLevel
  /** Machine settings; none for cloth that never goes in water. */
  method?: WashMethod
  wash: string
  dry: string
  /** Ironing, or why to skip it. */
  iron: string
  /** Fabric conditioner (Comfort and the like), or what to use instead. */
  conditioner: string
  /** What to use on it and how often, most important first. The wash product's "often" is how
   * often to wash the piece. */
  routine: readonly CareStep[]
  /** One habit that adds the most years. */
  tip?: string
}

const COLD = 'Cold tap water'
const settings = (
  front: [cycle: string, water: string, rpm: number | 'no spin'],
  top: [cycle: string, spin: 'Low' | 'Medium' | 'High' | 'No spin'],
  soak: string,
): WashMethod => ({
  front: {
    cycle: front[0],
    water: front[1],
    spin: front[2] === 'no spin' ? 'No spin' : `${front[2]} rpm`,
  },
  top: { cycle: top[0], water: COLD, spin: top[1] === 'No spin' ? 'No spin' : `${top[1]} spin` },
  soak,
})

export const TEXTILE_CARE: Record<Textile, FabricCare> = {
  poplin: {
    level: 'machine',
    method: settings(
      ['Cotton', '30 °C', 800],
      ['Normal', 'Medium'],
      '20 min, if the collar is grimy',
    ),
    wash: 'Buttons undone, with similar colours. Rub a little liquid detergent or Vanish into the collar and cuffs first.',
    dry: 'On a hanger in the shade; smooth the collar, placket and cuffs while damp.',
    iron: 'Hot with steam while slightly damp: collar, cuffs, sleeves, then the body.',
    conditioner: 'A light dose keeps it soft; skip it if you like a crisp shirt.',
    routine: [
      { need: 'detergent', often: 'after 1–2 wears' },
      { need: 'stains', often: 'collar and cuffs, before each wash' },
      { need: 'conditioner', often: 'a light dose, if you like it soft' },
    ],
  },
  oxford: {
    level: 'machine',
    method: settings(
      ['Cotton', '30 °C', 800],
      ['Normal', 'Medium'],
      '20 min, if the collar is grimy',
    ),
    wash: 'Buttons and collar points undone, with similar colours.',
    dry: 'On a hanger in the shade, shaken out and smoothed.',
    iron: 'Medium-hot with steam, or not at all: Oxford looks right a little rumpled.',
    conditioner: 'Optional; a light dose softens it without losing its body.',
    routine: [
      { need: 'detergent', often: 'after 2–3 wears' },
      { need: 'stains', often: 'collar and cuffs, when grimy' },
    ],
  },
  linen: {
    level: 'gentle',
    method: settings(['Delicates', '30 °C', 600], ['Delicate', 'Low'], '10 min at most'),
    wash: 'Inside out, in a half load so it can move freely.',
    dry: 'Straight onto a hanger while damp, in the shade. Never tumble: it shrinks and weakens.',
    iron: 'Very hot with plenty of steam while still damp, or wear the soft crumple.',
    conditioner:
      'Skip it: linen softens with every wash. Half a cup of white vinegar in the rinse helps in hard water.',
    routine: [{ need: 'detergent', often: 'after 2–3 wears, aired between' }],
    tip: 'The less it spins, the less it creases.',
  },
  seersucker: {
    level: 'gentle',
    method: settings(['Delicates', '30 °C', 600], ['Delicate', 'Low'], 'Not needed'),
    wash: 'Inside out.',
    dry: 'On a hanger; shake it out and the pucker comes back on its own.',
    iron: 'Never: pressing flattens the pucker that keeps it off the skin.',
    conditioner: 'Skip it.',
    routine: [{ need: 'detergent', often: 'after 1–2 wears' }],
    tip: 'The easiest cloth to travel with: no iron needed.',
  },
  dobby: {
    level: 'gentle',
    method: settings(['Delicates', '30 °C', 600], ['Delicate', 'Low'], '10 min at most'),
    wash: 'Inside out, with similar colours.',
    dry: 'On a hanger in the shade.',
    iron: 'Medium on the reverse with light steam; don’t press the texture flat.',
    conditioner: 'Optional, a light dose.',
    routine: [{ need: 'detergent', often: 'after 2–3 wears' }],
  },
  fluid: {
    level: 'hand',
    method: settings(['Hand wash', '20 °C', 400], ['Delicate', 'Low'], '5 min at most'),
    wash: 'In a mesh bag with a mild wash. Don’t wring: it’s weak when wet.',
    dry: 'On a padded hanger or flat, in the shade. Never tumble: it shrinks.',
    iron: 'Low to medium on the reverse while slightly damp, or a steamer.',
    conditioner: 'A light dose is fine.',
    routine: [{ need: 'delicates', often: 'after 2–3 wears' }],
    tip: 'The first wash can shrink it; check the label before the first wash.',
  },
  satin: {
    level: 'hand',
    method: settings(['Silk or Hand wash', '20 °C', 400], ['Delicate', 'Low'], '5 min at most'),
    wash: 'In a mesh bag with a pH-neutral or silk wash, or by hand.',
    dry: 'Flat or on a padded hanger, away from sun and heat.',
    iron: 'Low on the reverse through a cotton cloth.',
    conditioner: 'Skip it; it dulls the sheen.',
    routine: [{ need: 'delicates', often: 'after 2–3 wears' }],
  },
  flannel: {
    level: 'gentle',
    method: settings(['Delicates', '30 °C', 800], ['Delicate', 'Medium'], 'Not needed'),
    wash: 'Inside out, to keep the brushed nap from pilling.',
    dry: 'On a hanger; a low tumble only if it must dry fast.',
    iron: 'Rarely needed; medium if you do.',
    conditioner: 'Yes, a normal dose keeps the nap soft.',
    routine: [
      { need: 'detergent', often: 'after 3–4 wears' },
      { need: 'conditioner', often: 'a normal dose, every wash' },
    ],
    tip: 'Wash less: air it out between wears.',
  },
  twill: {
    level: 'machine',
    method: settings(['Cotton', '30 °C', 800], ['Normal', 'Medium'], '15 min, for grimy hems'),
    wash: 'Inside out, zipped and buttoned.',
    dry: 'Hang by the waistband in the shade.',
    iron: 'Medium-hot on the reverse, or steam out the creases.',
    conditioner: 'A light dose is fine; skip it for stretch chinos.',
    routine: [{ need: 'detergent', often: 'after 4–5 wears' }],
    tip: 'Spot clean between washes; chinos fade at the seams first.',
  },
  denim: {
    level: 'machine',
    method: settings(['Jeans or Cotton', '30 °C', 800], ['Normal', 'Medium'], 'No: the dye bleeds'),
    wash: 'Rarely (every 5–10 wears), inside out and buttoned. Wash new dark denim alone at first.',
    dry: 'Hang inside out in the shade. Never tumble: it shrinks and kills the stretch.',
    iron: 'Not needed; a quick steam if you want it sharp.',
    conditioner: 'Skip it: it breaks down stretch and dulls the indigo.',
    routine: [{ need: 'detergent', often: 'every 5–10 wears' }],
    tip: 'Air jeans out overnight instead of washing them.',
  },
  corduroy: {
    level: 'gentle',
    method: settings(['Delicates', '30 °C', 600], ['Delicate', 'Low'], 'Not needed'),
    wash: 'Inside out, so the pile doesn’t rub.',
    dry: 'Hang, and brush the pile in its direction while still damp.',
    iron: 'Avoid; steam from the inside if it creases.',
    conditioner: 'A light dose keeps the pile soft.',
    routine: [
      { need: 'detergent', often: 'after 4–5 wears' },
      { need: 'conditioner', often: 'a light dose, every wash' },
    ],
  },
  suiting: {
    level: 'specialist',
    wash: 'Dry clean only, and sparingly (once or twice a season); brush it after wearing and spot clean in between.',
    dry: 'Air it overnight on a shaped hanger before it goes back in the wardrobe.',
    iron: 'Steam, or press through a damp cloth on the wool setting.',
    conditioner: 'None.',
    routine: [
      { product: 'Dry cleaner', often: 'once or twice a season' },
      { product: 'Clothes brush', often: 'after each wear' },
    ],
    tip: 'Rest it a day between wears and store it in a breathable bag with cedar.',
  },
  canvas: {
    level: 'machine',
    method: settings(['Cotton', '40 °C', 1000], ['Normal', 'High'], '20 min, for grime'),
    wash: 'Inside out. Canvas sneakers: laces out, by hand with a soft brush, never in the machine.',
    dry: 'Hang in the shade; stuff sneakers with paper and dry them away from direct sun.',
    iron: 'Not needed; hot if you must.',
    conditioner: 'Skip it.',
    routine: [
      { need: 'detergent', often: 'after 3–4 wears' },
      { need: 'sneakers', often: 'by hand, when they look dirty' },
    ],
  },
  shell: {
    level: 'gentle',
    method: settings(['Synthetics', '30 °C', 600], ['Delicate', 'Low'], 'Not needed'),
    wash: 'Zips and Velcro closed, with a mild liquid; never powder.',
    dry: 'Hang to dry; a short low tumble revives the water-repellent finish.',
    iron: 'Never: nylon melts.',
    conditioner: 'Never: it clogs the water repellency.',
    routine: [{ need: 'delicates', often: 'a few times a season, or when grimy' }],
  },
  leather: {
    level: 'specialist',
    wash: 'Never in water: wipe with a damp cloth.',
    dry: 'If it gets wet, dry it slowly away from heat; shoes on cedar shoe trees or stuffed with paper.',
    iron: 'Never.',
    conditioner: 'Leather cream or polish every 2–3 months, never fabric conditioner.',
    routine: [{ need: 'leather', often: 'cream or polish every 2–3 months' }],
    tip: 'In the monsoon, wipe off any mould and store it with silica gel in a breathable bag.',
  },
  suede: {
    level: 'specialist',
    wash: 'Never in water: brush with a suede brush and lift marks with a suede eraser.',
    dry: 'If it gets wet, blot it, dry it away from heat, then brush the nap back up.',
    iron: 'Never.',
    conditioner: 'None; a protector spray before the first wear and each season.',
    routine: [{ need: 'suede', often: 'brush after wearing; protector spray each season' }],
    tip: 'Keep it out of the monsoon.',
  },
  jersey: {
    level: 'machine',
    method: settings(
      ['Cotton', '30 °C', 800],
      ['Normal', 'Medium'],
      '15–20 min if sweaty, no longer: colours bleed',
    ),
    wash: 'Inside out (it protects prints and slows pilling), with similar colours.',
    dry: 'Fold over a line or dry flat: a hanger stretches the shoulders. Shade, so colours don’t fade.',
    iron: 'Low to medium inside out, never over a print; often not needed.',
    conditioner: 'A light dose keeps cotton tees soft.',
    routine: [
      { need: 'detergent', often: 'after every wear' },
      { need: 'conditioner', often: 'a light dose, every wash' },
    ],
    tip: 'Graphic tees: always inside out, never tumbled.',
  },
  pique: {
    level: 'machine',
    method: settings(['Cotton', '30 °C', 800], ['Normal', 'Medium'], '15 min if sweaty'),
    wash: 'Inside out, placket buttoned.',
    dry: 'Flat or folded over a line, collar laid flat so it doesn’t curl.',
    iron: 'Low on the collar only.',
    conditioner: 'A light dose.',
    routine: [
      { need: 'detergent', often: 'after 1–2 wears' },
      { need: 'conditioner', often: 'a light dose, every wash' },
    ],
  },
  rib: {
    level: 'gentle',
    method: settings(['Delicates', '30 °C', 600], ['Delicate', 'Low'], 'Not needed'),
    wash: 'Inside out.',
    dry: 'Flat, reshaped while damp: hanging stretches it.',
    iron: 'Not needed.',
    conditioner: 'A light dose.',
    routine: [{ need: 'detergent', often: 'after every wear' }],
  },
  waffle: {
    level: 'gentle',
    method: settings(['Delicates', '30 °C', 600], ['Delicate', 'Low'], 'Not needed'),
    wash: 'Inside out, with other soft clothes.',
    dry: 'Flat or folded over a line.',
    iron: 'Not needed.',
    conditioner: 'Skip it: it flattens the waffle.',
    routine: [{ need: 'detergent', often: 'after 2–3 wears' }],
  },
  'fine-knit': {
    level: 'gentle',
    method: settings(['Wool', '20 °C', 400], ['Wool or Delicate', 'Low'], '5 min at most'),
    wash: 'In a mesh bag. Wool or merino by hand if you prefer: squeeze, don’t wring.',
    dry: 'Flat on a towel, reshaped. Never hang or tumble.',
    iron: 'None; steam out creases.',
    conditioner: 'Cotton knits: a light dose. Wool: a wool-safe conditioner or none.',
    routine: [{ need: 'delicates', often: 'after 3–5 wears, aired between' }],
    tip: 'Fold knits, never hang them; comb off pills.',
  },
  'heavy-knit': {
    level: 'hand',
    method: settings(['Wool or Hand wash', '20 °C', 400], ['Wool', 'No spin'], '10 min, no more'),
    wash: 'Rarely, ideally by hand; squeeze the water out gently in a towel.',
    dry: 'Flat on a towel for a day or two, reshaped.',
    iron: 'Never.',
    conditioner: 'A wool-safe conditioner or none.',
    routine: [{ need: 'delicates', often: 'rarely: every 5–10 wears' }],
    tip: 'Store folded with cedar; air it between wears instead of washing.',
  },
  'open-knit': {
    level: 'hand',
    method: settings(['Hand wash', '20 °C', 400], ['Delicate', 'Low'], '5 min at most'),
    wash: 'In a mesh bag, away from zips and Velcro: it snags.',
    dry: 'Flat, reshaped.',
    iron: 'Not needed.',
    conditioner: 'A light dose.',
    routine: [{ need: 'delicates', often: 'after 2–3 wears' }],
  },
  fleece: {
    level: 'machine',
    method: settings(['Synthetics', '30 °C', 800], ['Normal', 'Medium'], 'Not needed'),
    wash: 'Inside out, with other soft clothes (not denim or towels: they pill it).',
    dry: 'Hang, or a low tumble.',
    iron: 'Never.',
    conditioner: 'Skip it: it mats the fleece and makes it pill.',
    routine: [{ need: 'detergent', often: 'after 3–4 wears' }],
  },
  performance: {
    level: 'machine',
    method: settings(
      ['Sportswear or Synthetics', '30 °C', 800],
      ['Quick or Delicate', 'Medium'],
      '30 min with a cup of white vinegar if it smells',
    ),
    wash: 'Inside out, soon after the gym (not left sweaty in a bag), apart from cotton and towels.',
    dry: 'Hang in the shade. No tumble: heat breaks the stretch and sets odour.',
    iron: 'Never, or the lowest setting.',
    conditioner: 'Never: it clogs the wicking and traps smell.',
    routine: [{ need: 'activewear', often: 'after every wear, the same day' }],
  },
}

/** What a blend changes, shown only when the owner's pieces in that cloth contain the fibre. */
export const FIBRE_CARE: Partial<Record<Fibre, string>> = {
  elastane:
    'With stretch: stay at 30 °C or below, no tumble and no conditioner; heat and softener wear out the stretch.',
  wool: 'With wool: a wool cycle or hand wash in a wool wash, cold, and dry flat.',
  cashmere: 'With cashmere: hand wash cold in a wool wash, dry flat, fold to store.',
  silk: 'With silk: hand wash cold with a pH-neutral wash, no conditioner, no sun.',
  viscose: 'With viscose: cold and gentle, no wringing; it shrinks when hot.',
  modal: 'With modal: cold and gentle, no tumble.',
  lyocell: 'With lyocell: cold and gentle; a short low tumble at most.',
  polyester: 'With polyester: a low iron setting; it melts before cotton scorches.',
  nylon: 'With nylon: a low iron setting, or none.',
}

/** Where a habit belongs in a laundry day, in the order they come. */
export const LAUNDRY_STAGES = ['before', 'machine', 'after', 'between'] as const
export type LaundryStage = (typeof LAUNDRY_STAGES)[number]

export const LAUNDRY_STAGE_LABELS: Record<LaundryStage, string> = {
  before: 'Before the wash',
  machine: 'In the machine',
  after: 'After the wash',
  between: 'Between wears',
}

export type LaundryBasic = { stage: LaundryStage; title: string; text: string }

/** Habits that keep every piece looking new for longer, whatever the machine. */
export const LAUNDRY_BASICS: readonly LaundryBasic[] = [
  {
    stage: 'before',
    title: 'Sort and prep',
    text: 'Darks, lights and whites apart; prints, darks and knits inside out; zips closed, shirt buttons undone, pockets empty.',
  },
  {
    stage: 'before',
    title: 'Less detergent',
    text: 'Hard water plus too much detergent leaves a residue that stiffens and greys clothes. Measure it, and prefer liquid.',
  },
  {
    stage: 'machine',
    title: '30 °C is enough',
    text: 'Cold washes clean everyday wear and keep colour and shape. Save 60 °C for whites, innerwear and towels.',
  },
  {
    stage: 'machine',
    title: 'Conditioner, selectively',
    text: 'Half a dose for cotton tees, flannel and shirts; never for denim, dry-fit, fleece, shells or wool.',
  },
  {
    stage: 'after',
    title: 'Unload promptly',
    text: 'Take clothes out within 30 minutes of the cycle ending: left in the drum, they crease and start to smell.',
  },
  {
    stage: 'after',
    title: 'Shade, not sun',
    text: 'Indian sun fades darks in hours: dry inside out in the shade. Only whites gain from the sun.',
  },
  {
    stage: 'after',
    title: 'Monsoon drying',
    text: 'Dry indoors under a fan with space between hangers, never leave clothes damp, and add an antibacterial rinse if they smell musty.',
  },
  {
    stage: 'between',
    title: 'Wash less',
    text: 'Air clothes overnight between wears; jeans, knits and suits last years longer washed rarely.',
  },
  {
    stage: 'between',
    title: 'Treat stains at once',
    text: 'Blot, don’t rub, and rinse from the back in cold water the same day; a stain left to set rarely comes out fully.',
  },
  {
    stage: 'between',
    title: 'Store clean and dry',
    text: 'Put away only clean, fully dry clothes: knits folded, shirts on wide hangers, and silica gel in the wardrobe through the monsoon.',
  },
]

/** What changes with the machine. */
export const MACHINE_BASICS: Record<Machine, readonly LaundryBasic[]> = {
  front: [
    {
      stage: 'before',
      title: 'Front-load detergent',
      text: 'Use a low-suds “Matic Front Load” liquid in the drawer; hand-wash powders over-foam and leave residue.',
    },
    {
      stage: 'after',
      title: 'Door ajar after',
      text: 'Leave the door and drawer open after each wash and wipe the rubber seal weekly, or it grows mould.',
    },
  ],
  top: [
    {
      stage: 'before',
      title: 'Top-load detergent',
      text: 'Use a “Matic Top Load” liquid, dissolved in the water before the clothes go in.',
    },
    {
      stage: 'machine',
      title: 'Don’t overfill',
      text: 'Fill the drum about three quarters and choose the water level for the load: clothes need room to turn.',
    },
  ],
}
