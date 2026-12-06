/**
 * How to wash, dry, iron and condition each textile so it lasts, for the Laundry tab. Written for
 * the owner's conditions: hard water in Indian cities, strong sun that fades darks, and monsoon
 * damp. Care follows the textile (how the cloth is made) first, because that decides shrinking,
 * stretching and creasing; fibre notes add what a blend changes (stretch, wool, silk, viscose)
 * and are shown only when the owner's pieces in that cloth contain the fibre.
 */
import type { Fibre, Textile } from './taxonomy.ts'

/** How much handling the cloth needs, from the easiest to the most careful. */
export const CARE_LEVELS = ['machine', 'gentle', 'hand', 'specialist'] as const
export type CareLevel = (typeof CARE_LEVELS)[number]

export const CARE_LEVEL_LABELS: Record<CareLevel, string> = {
  machine: 'Machine wash',
  gentle: 'Gentle cycle',
  hand: 'Hand wash',
  specialist: 'No water: specialist care',
}

export type FabricCare = {
  level: CareLevel
  wash: string
  dry: string
  /** Ironing, or why to skip it. */
  iron: string
  /** Fabric conditioner (Comfort and the like), or what to use instead. */
  conditioner: string
  /** One habit that adds the most years. */
  tip?: string
}

export const TEXTILE_CARE: Record<Textile, FabricCare> = {
  poplin: {
    level: 'machine',
    wash: 'Machine at 30 °C on a shirts or gentle cycle, buttons undone, with similar colours.',
    dry: 'On a hanger in the shade; smooth the collar, placket and cuffs while damp.',
    iron: 'Hot with steam while slightly damp: collar, cuffs, sleeves, then the body.',
    conditioner: 'A light dose keeps it soft; skip it if you like a crisp shirt.',
    tip: 'Rub a little liquid detergent into the collar and cuffs before washing to stop rings.',
  },
  oxford: {
    level: 'machine',
    wash: 'Machine at 30 °C on a normal cycle, buttons and collar points undone.',
    dry: 'On a hanger in the shade, shaken out and smoothed.',
    iron: 'Medium-hot with steam, or not at all: Oxford looks right a little rumpled.',
    conditioner: 'Optional; a light dose softens it without losing its body.',
  },
  linen: {
    level: 'gentle',
    wash: 'Gentle cycle at 30 °C, inside out, a half load and a low spin (800 or less).',
    dry: 'Straight onto a hanger while damp, in the shade. Never tumble: it shrinks and weakens.',
    iron: 'Very hot with plenty of steam while still damp, or wear the soft crumple.',
    conditioner:
      'Skip it: linen softens with every wash. Half a cup of white vinegar in the rinse helps in hard water.',
    tip: 'The less it spins, the less it creases.',
  },
  seersucker: {
    level: 'gentle',
    wash: 'Gentle cycle at 30 °C, inside out.',
    dry: 'On a hanger; shake it out and the pucker comes back on its own.',
    iron: 'Never: pressing flattens the pucker that keeps it off the skin.',
    conditioner: 'Skip it.',
    tip: 'The easiest cloth to travel with: no iron needed.',
  },
  dobby: {
    level: 'gentle',
    wash: 'Gentle cycle at 30 °C, inside out.',
    dry: 'On a hanger in the shade.',
    iron: 'Medium on the reverse with light steam; don’t press the texture flat.',
    conditioner: 'Optional, a light dose.',
  },
  fluid: {
    level: 'hand',
    wash: 'Hand wash or a delicates cycle, cold, with a mild detergent. Don’t wring: it’s weak when wet.',
    dry: 'On a padded hanger or flat, in the shade. Never tumble: it shrinks.',
    iron: 'Low to medium on the reverse while slightly damp, or a steamer.',
    conditioner: 'A light dose is fine.',
    tip: 'The first wash can shrink it; check the label before the first wash.',
  },
  satin: {
    level: 'hand',
    wash: 'Hand wash cold with a pH-neutral or silk wash, or a delicates cycle in a mesh bag.',
    dry: 'Flat or on a padded hanger, away from sun and heat.',
    iron: 'Low on the reverse through a cotton cloth.',
    conditioner: 'Skip it; it dulls the sheen.',
  },
  flannel: {
    level: 'gentle',
    wash: 'Gentle cycle at 30 °C, inside out, to keep the brushed nap from pilling.',
    dry: 'On a hanger; a low tumble only if it must dry fast.',
    iron: 'Rarely needed; medium if you do.',
    conditioner: 'Yes, a normal dose keeps the nap soft.',
    tip: 'Wash less: air it out between wears.',
  },
  twill: {
    level: 'machine',
    wash: 'Machine at 30 °C inside out, zipped and buttoned.',
    dry: 'Hang by the waistband in the shade.',
    iron: 'Medium-hot on the reverse, or steam out the creases.',
    conditioner: 'A light dose is fine; skip it for stretch chinos.',
    tip: 'Spot clean between washes; chinos fade at the seams first.',
  },
  denim: {
    level: 'machine',
    wash: 'Rarely (every 5–10 wears), cold, inside out and buttoned, with a dark-colour detergent. Wash new dark denim alone at first: the dye bleeds.',
    dry: 'Hang inside out in the shade. Never tumble: it shrinks and kills the stretch.',
    iron: 'Not needed; a quick steam if you want it sharp.',
    conditioner: 'Skip it: it breaks down stretch and dulls the indigo.',
    tip: 'Air jeans out overnight instead of washing them.',
  },
  corduroy: {
    level: 'gentle',
    wash: 'Gentle cycle, cold, inside out.',
    dry: 'Hang, and brush the pile in its direction while still damp.',
    iron: 'Avoid; steam from the inside if it creases.',
    conditioner: 'A light dose keeps the pile soft.',
  },
  suiting: {
    level: 'specialist',
    wash: 'Dry clean only, and sparingly (once or twice a season); brush it after wearing and spot clean in between.',
    dry: 'Air it overnight on a shaped hanger before it goes back in the wardrobe.',
    iron: 'Steam, or press through a damp cloth on the wool setting.',
    conditioner: 'None.',
    tip: 'Rest it a day between wears and store it in a breathable bag with cedar.',
  },
  canvas: {
    level: 'machine',
    wash: 'Machine at 30–40 °C inside out. Canvas sneakers: laces out, hand wash with a soft brush.',
    dry: 'Hang in the shade; stuff sneakers with paper and dry them away from direct sun.',
    iron: 'Not needed; hot if you must.',
    conditioner: 'Skip it.',
  },
  shell: {
    level: 'gentle',
    wash: 'Gentle cycle, cold, zips closed, with a mild or tech wash; no powder.',
    dry: 'Hang to dry; a short low tumble revives the water-repellent finish.',
    iron: 'Never: nylon melts.',
    conditioner: 'Never: it clogs the water repellency.',
  },
  leather: {
    level: 'specialist',
    wash: 'Never in water: wipe with a damp cloth.',
    dry: 'If it gets wet, dry it slowly away from heat; shoes on cedar shoe trees or stuffed with paper.',
    iron: 'Never.',
    conditioner: 'Leather cream or conditioner every 2–3 months, never fabric conditioner.',
    tip: 'In the monsoon, wipe off any mould and store it with silica gel in a breathable bag.',
  },
  suede: {
    level: 'specialist',
    wash: 'Never in water: brush with a suede brush and lift marks with a suede eraser.',
    dry: 'If it gets wet, blot it, dry it away from heat, then brush the nap back up.',
    iron: 'Never.',
    conditioner: 'None; a suede protector spray before the first wear and each season.',
    tip: 'Keep it out of the monsoon.',
  },
  jersey: {
    level: 'machine',
    wash: 'Machine at 30 °C inside out (it protects prints and slows pilling), with similar colours.',
    dry: 'Fold over a line or dry flat: a hanger stretches the shoulders. Shade, so colours don’t fade.',
    iron: 'Low to medium inside out, never over a print; often not needed.',
    conditioner: 'A light dose (Comfort or similar) keeps cotton tees soft.',
    tip: 'Graphic tees: always inside out, never tumbled.',
  },
  pique: {
    level: 'machine',
    wash: 'Machine at 30 °C inside out, placket buttoned.',
    dry: 'Flat or folded over a line, collar laid flat so it doesn’t curl.',
    iron: 'Low on the collar only.',
    conditioner: 'A light dose.',
  },
  rib: {
    level: 'gentle',
    wash: 'Gentle cycle, cold, inside out.',
    dry: 'Flat, reshaped while damp: hanging stretches it.',
    iron: 'Not needed.',
    conditioner: 'A light dose.',
  },
  waffle: {
    level: 'gentle',
    wash: 'Gentle cycle at 30 °C.',
    dry: 'Flat or folded over a line.',
    iron: 'Not needed.',
    conditioner: 'Skip it: it flattens the waffle.',
  },
  'fine-knit': {
    level: 'gentle',
    wash: 'Cotton knits: gentle or wool cycle, cold, in a mesh bag. Wool or merino: hand wash cold in a wool wash (Ezee or similar), squeeze, don’t wring.',
    dry: 'Flat on a towel, reshaped. Never hang or tumble.',
    iron: 'None; steam out creases.',
    conditioner: 'Cotton knits: a light dose. Wool: a wool-safe conditioner or none.',
    tip: 'Fold knits, never hang them; comb off pills.',
  },
  'heavy-knit': {
    level: 'hand',
    wash: 'Rarely; hand wash cold in a wool wash, squeeze out gently in a towel.',
    dry: 'Flat on a towel for a day or two, reshaped.',
    iron: 'Never.',
    conditioner: 'A wool-safe conditioner or none.',
    tip: 'Store folded with cedar; air it between wears instead of washing.',
  },
  'open-knit': {
    level: 'hand',
    wash: 'Hand wash cold, or a delicates cycle in a mesh bag: it snags.',
    dry: 'Flat, reshaped.',
    iron: 'Not needed.',
    conditioner: 'A light dose.',
    tip: 'Keep it away from zips and Velcro in the wash.',
  },
  fleece: {
    level: 'machine',
    wash: 'Machine at 30 °C inside out, with other soft clothes (not denim or towels: they pill it).',
    dry: 'Hang, or a low tumble.',
    iron: 'Never.',
    conditioner: 'Skip it: it mats the fleece and makes it pill.',
  },
  performance: {
    level: 'machine',
    wash: 'Cold, inside out, soon after the gym (not left sweaty in a bag), with a sports detergent or a splash of white vinegar for odour.',
    dry: 'Hang in the shade. No tumble: heat breaks the stretch and sets odour.',
    iron: 'Never, or the lowest setting.',
    conditioner: 'Never: it clogs the wicking and traps smell.',
    tip: 'Wash it apart from cotton and towels, which shed lint into it.',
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

export type LaundryBasic = { title: string; text: string }

/** Habits that keep every piece looking new for longer. */
export const LAUNDRY_BASICS: readonly LaundryBasic[] = [
  {
    title: 'Sort first',
    text: 'Darks, lights and whites apart, and heavy denim away from tees and knits.',
  },
  {
    title: '30 °C is enough',
    text: 'Cold washes clean everyday wear and keep colour and shape. Save 60 °C for whites, innerwear and towels.',
  },
  {
    title: 'Inside out, closed up',
    text: 'Turn prints, darks and knits inside out, close zips, undo shirt buttons and empty pockets.',
  },
  {
    title: 'Less detergent',
    text: 'Hard water plus too much detergent leaves a residue that stiffens and greys clothes. Measure it, and prefer liquid.',
  },
  {
    title: 'Shade, not sun',
    text: 'Indian sun fades darks in hours: dry inside out in the shade. Only whites gain from the sun.',
  },
  {
    title: 'Monsoon drying',
    text: 'Dry indoors under a fan with space between hangers, never leave clothes damp, and add an antibacterial rinse if they smell musty.',
  },
  {
    title: 'Conditioner, selectively',
    text: 'Half a dose of Comfort or similar for cotton tees, flannel and shirts; never for denim, dry-fit, fleece, shells or wool.',
  },
  {
    title: 'Wash less',
    text: 'Air clothes overnight between wears; jeans, knits and suits last years longer washed rarely.',
  },
]
