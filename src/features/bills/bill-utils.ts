import type { Bill, BillLine, Item } from '#shared/model/schema.ts'
import { matchingItem } from '#shared/bills/matching.ts'
import { formatMonth, plural } from '@/lib/format'

export const statusText: Record<Bill['status'], string> = {
  queued: 'Waiting',
  researching: 'Reading',
  ready: 'Ready',
  failed: 'Failed',
}

export const isWorking = (bill: Bill) => bill.status === 'queued' || bill.status === 'researching'

export const billTitle = (bill: Bill) => (bill.store ? `${bill.store} bill` : 'Bill')

export const billWhen = (bill: Bill) =>
  bill.purchasedAt ? formatMonth(bill.purchasedAt) : undefined

export type LineMatch = { item: Item; owned: boolean }

export function lineMatch(line: BillLine, items: readonly Item[]): LineMatch | undefined {
  if (line.verdict === 'added') return undefined
  const item = matchingItem(line, items)
  return item ? { item, owned: item.status !== 'wishlist' } : undefined
}

export function billProgress(bill: Bill): string | undefined {
  if (bill.status !== 'ready') return undefined
  const added = bill.lines.filter((line) => line.verdict === 'added').length
  const open = bill.lines.filter((line) => !line.verdict).length
  return [
    plural(bill.lines.length, 'piece'),
    added > 0 && `${added} added`,
    open > 0 && open < bill.lines.length && `${open} to review`,
  ]
    .filter(Boolean)
    .join(' · ')
}
