/**
 * The owner's golden-aesthetic proportion rules, from body measurements (height in cm, the rest
 * in inches; ratios don't mind the unit). Each figure carries the range the rule aims for, so the
 * My profile tab can say where the body sits now and where the target would put it.
 *
 * - Shoulder to waist ~1.6 : 1, the V-taper: shoulder girth (around the deltoids) to waist girth.
 *   Without a shoulder girth it falls back to shoulder width across the back against the waist's
 *   front width (about a third of its girth), which reads on the same scale.
 * - Chest to waist ~1.3–1.4 : 1.
 * - Waist ~43–45 % of height.
 * - Thigh to waist ~0.70–0.75.
 * - Arms = calves = neck, the symmetry rule: how far the largest of the three is above the
 *   smallest (1.00 is perfectly even).
 * - BMI, 18.5–25, as a health check (it ignores muscle); leg to height, inseam / height.
 */
import type { BodyStats } from '../model/schema.ts'

export type Proportion = {
  key:
    'shoulderWaist' | 'chestWaist' | 'waistHeight' | 'thighWaist' | 'symmetry' | 'bmi' | 'legHeight'
  label: string
  value: number
  /** The range the rule aims for. */
  ideal: string
  good: boolean
  /**
   * How far outside the aim's range the value sits, as a share of the nearest end (0 inside it),
   * so the screen can say on target, close or far like the Body table's changes.
   */
  gap: number
}

const round = (value: number, places = 2) => Math.round(value * 10 ** places) / 10 ** places
const within = (value: number, low: number, high: number) => value >= low && value <= high
const gapFrom = (value: number, low: number, high: number) =>
  value < low ? (low - value) / low : value > high ? (value - high) / high : 0

export function proportions(body: BodyStats): Proportion[] {
  const list: Proportion[] = []
  const { heightCm, weightKg, chestIn, waistIn, shoulderIn, shouldersAroundIn, inseamIn } = body
  const heightIn = heightCm ? heightCm / 2.54 : undefined

  if (waistIn && (shouldersAroundIn || shoulderIn)) {
    const ratio = shouldersAroundIn
      ? shouldersAroundIn / waistIn
      : (shoulderIn ?? 0) / (waistIn / 3)
    list.push({
      key: 'shoulderWaist',
      label: shouldersAroundIn ? 'Shoulder to waist' : 'Shoulder to waist (by width)',
      value: round(ratio),
      ideal: 'about 1.60',
      good: within(ratio, 1.55, 1.7),
      gap: gapFrom(ratio, 1.55, 1.7),
    })
  }
  if (chestIn && waistIn) {
    const ratio = chestIn / waistIn
    list.push({
      key: 'chestWaist',
      label: 'Chest to waist',
      value: round(ratio),
      ideal: '1.30–1.40',
      good: within(ratio, 1.28, 1.42),
      gap: gapFrom(ratio, 1.28, 1.42),
    })
  }
  if (heightIn && waistIn) {
    const ratio = waistIn / heightIn
    list.push({
      key: 'waistHeight',
      label: 'Waist to height',
      value: round(ratio, 3),
      ideal: '0.43–0.45',
      good: within(ratio, 0.42, 0.455),
      gap: gapFrom(ratio, 0.42, 0.455),
    })
  }
  if (body.thighIn && waistIn) {
    const ratio = body.thighIn / waistIn
    list.push({
      key: 'thighWaist',
      label: 'Thigh to waist',
      value: round(ratio),
      ideal: '0.70–0.75',
      good: within(ratio, 0.69, 0.76),
      gap: gapFrom(ratio, 0.69, 0.76),
    })
  }
  const trio = [body.armIn, body.calfIn, body.neckIn].filter((value) => value !== undefined)
  if (trio.length >= 2) {
    const ratio = Math.max(...trio) / Math.min(...trio)
    list.push({
      key: 'symmetry',
      label: trio.length === 3 ? 'Arm = calf = neck' : 'Arm, calf, neck (so far)',
      value: round(ratio),
      ideal: '1.00 (even)',
      good: ratio <= 1.05,
      gap: gapFrom(ratio, 1, 1.05),
    })
  }
  if (heightCm && weightKg) {
    const bmi = weightKg / (heightCm / 100) ** 2
    list.push({
      key: 'bmi',
      label: 'BMI',
      value: round(bmi, 1),
      ideal: '18.5–25',
      good: bmi >= 18.5 && bmi < 25,
      gap: gapFrom(bmi, 18.5, 25),
    })
  }
  if (heightIn && inseamIn) {
    const ratio = inseamIn / heightIn
    list.push({
      key: 'legHeight',
      label: 'Leg to height',
      value: round(ratio),
      ideal: '0.45 or more',
      good: ratio >= 0.45,
      gap: gapFrom(ratio, 0.45, Infinity),
    })
  }
  return list
}
