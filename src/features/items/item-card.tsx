import { Link } from '@tanstack/react-router'
import type { Item } from '#shared/schema.ts'
import { costPerWear, wearStatsFor } from '#shared/stats.ts'
import { Badge } from '@/components/ui/display'
import { formatPrice, formatRelativeDay } from '@/lib/format'
import { readOnly } from '@/lib/read-only'
import { ColorDots } from './colors'
import type { ItemActions } from './item-actions'
import { ItemMenu } from './item-actions'
import { ItemVisual } from './item-visual'
import { statusLabels, statusTones } from './labels'
import type { ClosetData } from './use-closet-data'

function wearLine(item: Item, data: ClosetData) {
  if (item.status === 'wishlist') {
    if (item.price === undefined) return 'No price yet'
    return item.quantity > 1
      ? `${formatPrice(item.price)} × ${item.quantity}`
      : formatPrice(item.price)
  }
  const stats = wearStatsFor(data.wearIndex, item.id)
  if (stats.count === 0) return 'Not worn yet'
  const perWear = costPerWear(item, stats.count)
  const parts = [`Worn ${stats.count}×`, stats.lastWorn && formatRelativeDay(stats.lastWorn)]
  if (perWear !== undefined) parts.push(`${formatPrice(perWear)}/wear`)
  return parts.filter(Boolean).join(' · ')
}

type ItemCardProps = {
  item: Item
  data: ClosetData
  actions: ItemActions
  onEdit: (item: Item) => void
}

export function ItemCard({ item, data, actions, onEdit }: ItemCardProps) {
  const brand = item.brandId ? data.lookups.brands.get(item.brandId)?.name : undefined
  const category = data.lookups.categories.get(item.categoryId)?.name
  const showStatus = item.status !== 'active' && item.status !== 'wishlist'

  return (
    <article className="group relative">
      <div className="relative">
        <ItemVisual item={item} swapOnHover className="aspect-[2/3]" />
        {showStatus && (
          <Badge tone={statusTones[item.status]} className="absolute top-3 left-3">
            {statusLabels[item.status]}
          </Badge>
        )}
      </div>
      <div className="mt-3 flex flex-col gap-1">
        <div className="flex items-start justify-between gap-3">
          <h3 className="truncate text-[11px] leading-4 tracking-[0.08em] uppercase">
            {item.name}
          </h3>
          <ColorDots colors={item.colors} />
        </div>
        <p className="truncate text-[11px] leading-4 text-fg-muted">
          {[brand, category].filter(Boolean).join(' · ')}
        </p>
        <p className="truncate text-[11px] leading-4">{wearLine(item, data)}</p>
      </div>
      <Link
        to="/items/$itemId"
        params={{ itemId: item.id }}
        aria-label={item.name}
        className="absolute inset-0 outline-offset-4"
      />
      {!readOnly && (
        <div className="absolute top-2 right-2 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100 has-data-popup-open:opacity-100">
          <ItemMenu item={item} actions={actions} onEdit={() => onEdit(item)} variant="soft" />
        </div>
      )}
    </article>
  )
}
