import { Link } from '@tanstack/react-router'
import { Shirt, ShoppingBag } from 'lucide-react'
import type { Item } from '#shared/model/schema.ts'
import { costPerWear, wearStatsFor } from '#shared/stats/wear-stats.ts'
import { IconButton } from '@/components/ui/button'
import { Badge } from '@/components/ui/display'
import { formatPrice, formatRelativeDay } from '@/lib/format'
import { readOnly } from '@/lib/read-only'
import { ColorDots } from '@/common/colors'
import type { ItemActions } from './item-actions'
import { ItemMenu } from './item-actions'
import { ItemVisual } from '@/common/item-visual'
import { statusLabels, statusTones } from '@/common/labels'
import type { ClosetData } from '@/common/closet-data'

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
  onWear?: (item: Item) => void
  compact?: boolean
}

export function ItemCard({ item, data, actions, onEdit, onWear, compact = false }: ItemCardProps) {
  const brand = item.brandId ? data.lookups.brands.get(item.brandId)?.name : undefined
  const category = data.lookups.categories.get(item.categoryId)?.name
  const badge = item.status === 'active' || item.status === 'wishlist' ? undefined : item.status

  return (
    <article className="group relative">
      <div className="relative">
        <ItemVisual item={item} swapOnHover className="aspect-[2/3]" />
        {badge && (
          <Badge tone={statusTones[badge]} className="absolute top-2 left-2">
            {statusLabels[badge]}
          </Badge>
        )}
      </div>
      <div className={compact ? 'mt-2' : 'mt-3 flex flex-col gap-1'}>
        <div className="flex items-start justify-between gap-2">
          <h3 className="truncate text-[11px] leading-4 tracking-[0.08em] uppercase">
            {item.name}
          </h3>
          <ColorDots colors={item.colors} />
        </div>
        {!compact && (
          <>
            <p className="truncate text-[11px] leading-4 text-fg-muted">
              {[brand, category].filter(Boolean).join(' · ')}
            </p>
            <p className="truncate text-[11px] leading-4">{wearLine(item, data)}</p>
          </>
        )}
      </div>
      <Link
        to="/items/$itemId"
        params={{ itemId: item.id }}
        aria-label={item.name}
        className="absolute inset-0 outline-offset-4"
      />
      {!readOnly && (
        <div className="absolute top-2 right-2 flex gap-1 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100 has-data-popup-open:opacity-100">
          {item.status === 'wishlist' && (
            <IconButton
              icon={ShoppingBag}
              label="Mark as bought"
              title="Mark as bought"
              variant="soft"
              onClick={() => actions.setStatus(item, 'active')}
            />
          )}
          {item.status === 'active' && onWear && (
            <IconButton
              icon={Shirt}
              label="Wear today"
              title="Wear today"
              variant="soft"
              onClick={() => onWear(item)}
            />
          )}
          <ItemMenu item={item} actions={actions} onEdit={() => onEdit(item)} variant="soft" />
        </div>
      )}
    </article>
  )
}
