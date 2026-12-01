/**
 * Scores out of 10: a weighted average of parameters, each worth 0..1, times 10. A parameter
 * with no signal (no feedback yet, no activity to judge) is left out and the other weights take
 * its share, so a missing signal never drags a score down. A cap stops a score that's missing
 * something basic (a look with no shoes) from looking better than it is.
 */

export type ScorePart = {
  key: string
  label: string
  weight: number
  /** 0..1, or undefined when there's nothing to judge. */
  value?: number
  /** One line on why it scored as it did. */
  note?: string
}

export type Score = {
  /** 0..10, one decimal. */
  value: number
  parts: ScorePart[]
  /** Set when a cap pulled the score down. */
  cap?: { max: number; reason: string }
}

export const clamp01 = (value: number) => Math.min(1, Math.max(0, value))

export function combine(parts: readonly ScorePart[], cap?: { max: number; reason: string }): Score {
  const used = parts.filter((part) => part.value !== undefined && part.weight > 0)
  const weights = used.reduce((sum, part) => sum + part.weight, 0)
  const raw =
    weights === 0
      ? 0
      : (10 * used.reduce((sum, part) => sum + part.weight * clamp01(part.value ?? 0), 0)) / weights
  const capped = cap !== undefined && raw > cap.max
  return {
    value: Math.round((capped ? cap.max : raw) * 10) / 10,
    parts: [...parts],
    cap: capped ? cap : undefined,
  }
}

export function average(values: readonly (number | undefined)[]): number | undefined {
  const known = values.filter((value): value is number => value !== undefined)
  return known.length === 0
    ? undefined
    : known.reduce((sum, value) => sum + value, 0) / known.length
}

export type ScoreBand = 'excellent' | 'good' | 'fine' | 'weak'

export function scoreBand(value: number): ScoreBand {
  if (value >= 9) return 'excellent'
  if (value >= 7) return 'good'
  if (value >= 5) return 'fine'
  return 'weak'
}
