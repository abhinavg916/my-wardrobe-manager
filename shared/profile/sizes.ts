/**
 * Clothing sizes from body measurements, and sizes as words for prompts and new items.
 *
 * Tops follow the chest girth on common Indian / EU men's size charts (Zara, Uniqlo, H&M sit
 * within a few cm of these bands); trouser waist and inseam are the body measurement in inches,
 * with EU waist sizes 10 above UK (32 → 42).
 */
import type { BodyStats, CategoryGroup, ClothingSizes, TopSize } from '../model/schema.ts'

/** Smallest chest girth (cm) for each top size. */
const TOP_BANDS: readonly [TopSize, number][] = [
  ['3XL', 128],
  ['XXL', 120],
  ['XL', 112],
  ['L', 104],
  ['M', 96],
  ['S', 88],
  ['XS', 0],
]

export const topSizeForChest = (chestCm: number): TopSize =>
  TOP_BANDS.find(([, from]) => chestCm >= from)?.[0] ?? 'XS'

export const inches = (cm: number) => Math.round(cm / 2.54)

/** The sizes a body would wear; the shoe size can't be read off the body, so it's kept. */
export function sizesForBody(body: BodyStats, keep: ClothingSizes = {}): ClothingSizes {
  return {
    top: body.chestCm ? topSizeForChest(body.chestCm) : keep.top,
    waistIn: body.waistCm ? inches(body.waistCm) : keep.waistIn,
    inseamIn: body.inseamCm ? inches(body.inseamCm) : keep.inseamIn,
    shoeUk: keep.shoeUk,
  }
}

export const waistLabel = (waistIn: number) => `EU ${waistIn + 10} (UK ${waistIn})`

/** The size to buy for a category group, in the words a size chart uses. */
export function sizeFor(group: CategoryGroup, sizes: ClothingSizes): string | undefined {
  if (group === 'tops' || group === 'outerwear' || group === 'innerwear') return sizes.top
  if (group === 'bottoms') return sizes.waistIn ? waistLabel(sizes.waistIn) : undefined
  if (group === 'footwear') return sizes.shoeUk ? `UK ${sizes.shoeUk}` : undefined
  return undefined
}
