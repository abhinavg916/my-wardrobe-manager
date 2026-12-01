import { daysBetween, toLocalIsoDate } from '#shared/calendar/dates.ts'

const rupees = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
})

export const formatPrice = (value: number) => rupees.format(value)

const shortDate = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' })
const longDate = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

function parseLocalDate(isoDate: string) {
  const [year = 1970, month = 1, day = 1] = isoDate.split('-').map(Number)
  return new Date(year, month - 1, day)
}

const monthYear = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' })
const weekday = new Intl.DateTimeFormat('en-IN', { weekday: 'short' })

export const formatMonth = (isoDate: string) => monthYear.format(parseLocalDate(isoDate))

export const formatWeekday = (isoDate: string) => weekday.format(parseLocalDate(isoDate))

export const formatShortDate = (isoDate: string) => shortDate.format(parseLocalDate(isoDate))

export function formatDate(isoDate: string) {
  return longDate.format(parseLocalDate(isoDate))
}

export function formatDateRange(start: string, end: string) {
  if (start === end) return formatDate(start)
  if (start.slice(0, 7) === end.slice(0, 7)) return `${Number(start.slice(8))}–${formatDate(end)}`
  const sameYear = start.slice(0, 4) === end.slice(0, 4)
  return `${sameYear ? formatShortDate(start) : formatDate(start)} – ${formatDate(end)}`
}

export function formatRelativeDay(isoDate: string, today = toLocalIsoDate()) {
  const days = daysBetween(isoDate, today)
  if (days <= 0) return 'today'
  if (days === 1) return 'yesterday'
  if (days < 7) return `${days} days ago`
  if (days < 30) {
    const weeks = Math.round(days / 7)
    return `${weeks} week${weeks === 1 ? '' : 's'} ago`
  }
  const sameYear = isoDate.slice(0, 4) === today.slice(0, 4)
  return sameYear ? shortDate.format(parseLocalDate(isoDate)) : formatDate(isoDate)
}

export const plural = (count: number, word: string, pluralWord = `${word}s`) =>
  `${count} ${count === 1 ? word : pluralWord}`

export const capitalize = (value: string) => value.charAt(0).toUpperCase() + value.slice(1)
