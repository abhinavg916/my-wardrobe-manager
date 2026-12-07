import { sumBy } from 'es-toolkit'
import { formatPrice } from '@/lib/format'
import type { Shelf } from './filtering'

export function ShelfTitle({ shelf, wishlist }: { shelf: Shelf; wishlist: boolean }) {
  const toBuy = wishlist ? sumBy(shelf.items, (item) => (item.price ?? 0) * item.quantity) : 0
  return (
    <span className="flex items-baseline gap-2">
      <span className="font-heading text-base font-medium">{shelf.category?.name ?? 'Other'}</span>
      <span className="text-sm text-muted-foreground tabular-nums">
        {[shelf.items.length, toBuy > 0 && formatPrice(toBuy)].filter(Boolean).join(' · ')}
      </span>
    </span>
  )
}
