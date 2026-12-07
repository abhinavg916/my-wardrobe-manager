/**
 * Clothing sizes from body measurements (inches), and sizes as words for prompts and new items.
 *
 * Tops go by the garment's chest (across both sides), which is the body chest plus the ease the
 * owner likes: the gap between their body chest and the chest of shirts that fit them (3 in when
 * not known), matched to the nearest size on common Indian / EU charts (a regular-fit M is cut for
 * a 40 in garment chest, L 42, XL 44). Trouser waists move with the body waist from the size worn now (a 34 in waist wearing
 * 32 in trousers keeps that offset); EU waist sizes are 10 above UK (32 → 42).
 */
import { minBy } from 'es-toolkit'
import type {
  BodyStats,
  CategoryGroup,
  ClothingSizes,
  GarmentFit,
  TopSize,
} from '../model/schema.ts'

const DEFAULT_EASE = 3

/** The garment chest (in) each top size is cut for on common charts. */
const TOP_CHESTS: readonly [[TopSize, number], ...[TopSize, number][]] = [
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
  minBy(TOP_CHESTS, ([, chest]) => Math.abs(chest - chestIn))[0]

/** The ease the owner wears: garment chest minus body chest. */
export const chestEase = (now: BodyStats, fit: GarmentFit) =>
  now.chestIn && fit.chestIn ? fit.chestIn - now.chestIn : DEFAULT_EASE

/** Where trousers sit: the pelvis waist when measured, else the navel waist. */
const trouserWaist = (body: BodyStats) => body.lowWaistIn ?? body.waistIn

/** The sizes a body would wear, keeping the owner's ease and trouser offset. */
export function sizesForBody(
  body: BodyStats,
  worn: ClothingSizes,
  now: BodyStats,
  fit: GarmentFit,
): ClothingSizes {
  const nowWaist = trouserWaist(now)
  const targetWaist = trouserWaist(body)
  const waistOffset = worn.waistIn && nowWaist ? worn.waistIn - nowWaist : 0
  return {
    top: body.chestIn ? topSizeForGarmentChest(body.chestIn + chestEase(now, fit)) : worn.top,
    waistIn: targetWaist ? Math.round(targetWaist + waistOffset) : worn.waistIn,
    inseamIn: body.inseamIn ? Math.round(body.inseamIn) : worn.inseamIn,
    shoeUk: worn.shoeUk,
    footCm: worn.footCm,
  }
}

const quarter = (value: number) => Math.round(value * 4) / 4

/**
 * What clothes that fit will measure at a target body, keeping today's ease: each garment
 * measurement moves by as much as the body measurement under it (chest with chest, shoulder with
 * shoulder width, trouser waist with the pelvis waist, hip with hips). Length and sleeve stay, since height and arm
 * length don't change.
 */
export function garmentFitForBody(target: BodyStats, now: BodyStats, fit: GarmentFit): GarmentFit {
  const moved = (garment: number | undefined, from: number | undefined, to: number | undefined) =>
    garment === undefined
      ? undefined
      : quarter(garment + (to !== undefined && from !== undefined ? to - from : 0))
  return {
    chestIn: moved(fit.chestIn, now.chestIn, target.chestIn),
    shoulderIn: moved(fit.shoulderIn, now.shoulderIn, target.shoulderIn),
    lengthIn: fit.lengthIn,
    sleeveIn: fit.sleeveIn,
    waistIn: moved(fit.waistIn, trouserWaist(now), trouserWaist(target)),
    waistMaxIn: moved(fit.waistMaxIn, trouserWaist(now), trouserWaist(target)),
    hipIn: moved(fit.hipIn, now.hipsIn, target.hipsIn),
  }
}

/** The EU size for a UK (inch) trouser waist. */
export const euWaist = (waistIn: number) => `EU ${waistIn + 10}`

export const waistLabel = (waistIn: number) => `${euWaist(waistIn)} (UK ${waistIn})`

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
