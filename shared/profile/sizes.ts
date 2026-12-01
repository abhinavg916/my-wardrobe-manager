/**
 * Clothing sizes from body measurements (inches), and sizes as words for prompts and new items.
 *
 * Tops go by the garment's chest (across both sides), which is the body chest plus the ease the
 * owner likes: the gap between their body chest and the chest of shirts that fit them (3 in when
 * not known), matched to the nearest size on common Indian / EU charts (a regular-fit M is cut for
 * a 40 in garment chest, L 42, XL 44). Trouser waists move with the body waist from the size worn now (a 34 in waist wearing
 * 32 in trousers keeps that offset); EU waist sizes are 10 above UK (32 → 42).
 */
import type {
  BodyStats,
  CategoryGroup,
  ClothingSizes,
  GarmentFit,
  TopSize,
} from '../model/schema.ts'

const DEFAULT_EASE = 3

/** The garment chest (in) each top size is cut for on common charts. */
const TOP_CHESTS: readonly [TopSize, number][] = [
  ['XS', 36],
  ['S', 38],
  ['M', 40],
  ['L', 42],
  ['XL', 44],
  ['XXL', 46],
  ['3XL', 48],
]

/** The nearest size for a garment chest; halfway between two goes to the smaller one. */
export const topSizeForGarmentChest = (chestIn: number): TopSize =>
  TOP_CHESTS.reduce((best, entry) =>
    Math.abs(entry[1] - chestIn) < Math.abs(best[1] - chestIn) ? entry : best,
  )[0]

/** The ease the owner wears: garment chest minus body chest. */
export const chestEase = (now: BodyStats, fit: GarmentFit) =>
  now.chestIn && fit.chestIn ? fit.chestIn - now.chestIn : DEFAULT_EASE

/** The sizes a body would wear, keeping the owner's ease and trouser offset. */
export function sizesForBody(
  body: BodyStats,
  worn: ClothingSizes,
  now: BodyStats,
  fit: GarmentFit,
): ClothingSizes {
  const waistOffset = worn.waistIn && now.waistIn ? worn.waistIn - now.waistIn : 0
  return {
    top: body.chestIn ? topSizeForGarmentChest(body.chestIn + chestEase(now, fit)) : worn.top,
    waistIn: body.waistIn ? Math.round(body.waistIn + waistOffset) : worn.waistIn,
    inseamIn: body.inseamIn ? Math.round(body.inseamIn) : worn.inseamIn,
    shoeUk: worn.shoeUk,
    footCm: worn.footCm,
  }
}

export const waistLabel = (waistIn: number) => `EU ${waistIn + 10} (UK ${waistIn})`

export const shoeLabel = (sizes: ClothingSizes) =>
  [sizes.shoeUk && `UK ${sizes.shoeUk}`, sizes.footCm && `${sizes.footCm} cm foot`]
    .filter(Boolean)
    .join(', ') || undefined

/** The size to buy for a category group, in the words a size chart uses. */
export function sizeFor(group: CategoryGroup, sizes: ClothingSizes): string | undefined {
  if (group === 'tops' || group === 'outerwear' || group === 'innerwear') return sizes.top
  if (group === 'bottoms') return sizes.waistIn ? waistLabel(sizes.waistIn) : undefined
  if (group === 'footwear') return shoeLabel(sizes)
  return undefined
}

/** Height in feet and inches: 179 cm → 5′10½″. */
export function feetAndInches(heightCm: number): string {
  const heightIn = Math.round((heightCm / 2.54) * 2) / 2
  const feet = Math.floor(heightIn / 12)
  const inches = heightIn - feet * 12
  const whole = Math.floor(inches)
  const half = inches - whole >= 0.5 ? '½' : ''
  return `${feet}′${whole}${half}″`
}
