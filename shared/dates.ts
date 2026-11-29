/** Helpers for calendar dates stored as YYYY-MM-DD strings. */

const DAY_MS = 24 * 60 * 60 * 1000

/** The local calendar date of `date` (not UTC), e.g. "what day is it on my phone". */
export function toLocalIsoDate(date: Date = new Date()): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** The local calendar month of `date`, YYYY-MM. */
export function toLocalIsoMonth(date: Date = new Date()): string {
  return toLocalIsoDate(date).slice(0, 7)
}

/** Whole days from `from` to `to` (both YYYY-MM-DD). Negative if `to` is earlier. */
export function daysBetween(from: string, to: string): number {
  return Math.round((parseIsoDate(to) - parseIsoDate(from)) / DAY_MS)
}

function parseIsoDate(date: string): number {
  const [y, m, d] = date.split('-').map(Number)
  if (y === undefined || m === undefined || d === undefined) throw new Error(`Bad date: ${date}`)
  return Date.UTC(y, m - 1, d)
}

/** `date` moved by `days` calendar days (negative goes back). */
export function addDays(date: string, days: number): string {
  return new Date(parseIsoDate(date) + days * DAY_MS).toISOString().slice(0, 10)
}

/** The Monday on or before `date`. */
export function startOfWeek(date: string): string {
  const weekday = new Date(parseIsoDate(date)).getUTCDay() // 0 = Sunday
  return addDays(date, -((weekday + 6) % 7))
}
