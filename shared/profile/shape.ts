/**
 * The body shape, worked out from girths so "now" and "target" are judged the same way:
 * - oval: the waist is as big as the chest and hips,
 * - triangle: the hips are clearly bigger than the chest,
 * - inverted triangle: the shoulders (or chest, without a shoulder girth) far outgrow the hips,
 * - trapezoid: a clear taper from chest to waist, the classic V,
 * - rectangle: chest, waist and hips about the same.
 * Undefined until chest, waist and hips are all measured.
 */
import type { BodyShape, BodyStats } from '../model/schema.ts'

export function bodyShape(body: BodyStats): BodyShape | undefined {
  const { chestIn, waistIn, hipsIn, shouldersAroundIn } = body
  if (!chestIn || !waistIn || !hipsIn) return undefined
  if (waistIn >= chestIn * 0.98 && waistIn >= hipsIn * 0.98) return 'oval'
  if (hipsIn > chestIn * 1.05) return 'triangle'
  const upper = shouldersAroundIn ?? chestIn * 1.2
  if (upper / hipsIn >= 1.45) return 'inverted-triangle'
  if (chestIn / waistIn >= 1.2 || (shouldersAroundIn && shouldersAroundIn / waistIn >= 1.5)) {
    return 'trapezoid'
  }
  return 'rectangle'
}

export const shapeLabels: Record<BodyShape, string> = {
  rectangle: 'Rectangle',
  'inverted-triangle': 'Inverted triangle',
  triangle: 'Triangle',
  oval: 'Oval',
  trapezoid: 'Trapezoid (V)',
}
