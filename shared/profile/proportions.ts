/**
 * Proportions a stylist and a coach look at, from body measurements. Each figure comes with the
 * range that reads as balanced, so the My profile tab can say where the body sits now and where
 * the goal would put it.
 *
 * - BMI: weight / height², 18.5–25 is the usual healthy band (it ignores muscle).
 * - Waist to height: under 0.5 is the common health marker.
 * - Chest to waist: 1.2 or more reads athletic; the V-taper the brief dresses for.
 * - Shoulder to waist: shoulder width across the back against the waist's front width (waist girth
 *   / π, as if round); about 1.6 is the classic "golden" V.
 * - Leg to height: inseam / height, around 0.45 for most men; higher reads long-legged.
 */
import type { BodyStats } from '../model/schema.ts'

export type Proportion = {
  key: 'bmi' | 'waistHeight' | 'chestWaist' | 'shoulderWaist' | 'legHeight'
  label: string
  value: number
  /** Where it reads as balanced. */
  ideal: string
  good: boolean
}

const round = (value: number, places = 2) => Math.round(value * 10 ** places) / 10 ** places

export function proportions(body: BodyStats): Proportion[] {
  const list: Proportion[] = []
  const { heightCm, weightKg, chestCm, waistCm, shoulderCm, inseamCm } = body
  if (heightCm && weightKg) {
    const bmi = weightKg / (heightCm / 100) ** 2
    list.push({
      key: 'bmi',
      label: 'BMI',
      value: round(bmi, 1),
      ideal: '18.5–25',
      good: bmi >= 18.5 && bmi < 25,
    })
  }
  if (heightCm && waistCm) {
    const ratio = waistCm / heightCm
    list.push({
      key: 'waistHeight',
      label: 'Waist to height',
      value: round(ratio),
      ideal: 'under 0.50',
      good: ratio < 0.5,
    })
  }
  if (chestCm && waistCm) {
    const ratio = chestCm / waistCm
    list.push({
      key: 'chestWaist',
      label: 'Chest to waist',
      value: round(ratio),
      ideal: '1.20 or more',
      good: ratio >= 1.2,
    })
  }
  if (shoulderCm && waistCm) {
    const ratio = shoulderCm / (waistCm / Math.PI)
    list.push({
      key: 'shoulderWaist',
      label: 'Shoulder to waist',
      value: round(ratio),
      ideal: 'about 1.60',
      good: ratio >= 1.5,
    })
  }
  if (heightCm && inseamCm) {
    const ratio = inseamCm / heightCm
    list.push({
      key: 'legHeight',
      label: 'Leg to height',
      value: round(ratio),
      ideal: '0.45 or more',
      good: ratio >= 0.45,
    })
  }
  return list
}
