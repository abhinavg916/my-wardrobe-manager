import { Link } from '@tanstack/react-router'
import { Check, ImagePlus, Shirt, ShoppingBag } from 'lucide-react'
import { useState } from 'react'
import type { Item } from '#shared/model/schema.ts'
import { costPerWear, wearStatsFor } from '#shared/stats/wear-stats.ts'
import { IconButton } from '@/components/ui/button'
import {
  Badge,
  Card,
  CardAction,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/display'
import { formatPrice, formatRelativeDay } from '@/lib/format'
import { readOnly } from '@/lib/read-only'
import { ColorDots } from '@/common/colors'
import type { ItemActions } from './item-actions'
import { ItemMenu } from './item-actions'
import { ItemVisual } from '@/common/item-visual'
import { statusLabels, statusTones } from '@/common/labels'
import type { ClosetData } from '@/common/closet-data'
import { usePhotoDrop } from '@/common/use-photo-drop'
import { cn } from '@/lib/utils'

function wearLine(item: Item, data: ClosetData) {
  if (item.status === 'wishlist') {
    if (item.price === undefined) return undefined
    return item.quantity > 1
      ? `${formatPrice(item.price)} × ${item.quantity}`
      : formatPrice(item.price)
  }
  const stats = wearStatsFor(data.wearIndex, item.id)
  if (stats.count === 0) return undefined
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
  selecting?: boolean
  selected?: boolean
  onToggleSelect?: (item: Item, range: boolean) => void
}

export function ItemCard({
  item,
  data,
  actions,
  onEdit,
  onWear,
  compact = false,
  selecting = false,
  selected = false,
  onToggleSelect,
}: ItemCardProps) {
  const brand = item.brandId ? data.lookups.brands.get(item.brandId)?.name : undefined
  const wear = wearLine(item, data)
  const badge = item.status === 'active' || item.status === 'wishlist' ? undefined : item.status
  const photos = usePhotoDrop(item)
  const acceptsPhoto = !readOnly && !selecting && item.imageIds.length === 0
  const [reached, setReached] = useState(false)
  const reach = () => setReached(true)

  return (
    <Card
      size="sm"
      className={cn('group relative pt-0', selected && 'ring-2 ring-primary')}
      onPointerEnter={reach}
      onFocus={reach}
      {...(acceptsPhoto ? photos.dropProps : {})}
    >
      <div className="relative">
        <ItemVisual item={item} swapOnHover className="aspect-[2/3] rounded-none" />
        {badge && (
          <Badge tone={statusTones[badge]} overlay>
            {statusLabels[badge]}
          </Badge>
        )}
        {acceptsPhoto && (photos.dragging || photos.uploading) && (
          <div className="absolute inset-0 grid place-items-center bg-background/80 text-sm font-medium">
            <span className="inline-flex items-center gap-2">
              <ImagePlus className="size-4" />
              {photos.uploading ? 'Adding photo…' : 'Drop to add photo'}
            </span>
          </div>
        )}
        {selecting && (
          <span
            aria-hidden
            className={cn(
              'absolute top-2 left-2 grid size-5 place-items-center rounded-md border bg-background',
              selected && 'border-primary bg-primary text-primary-foreground',
            )}
          >
            {selected && <Check className="size-3.5" strokeWidth={3} />}
          </span>
        )}
      </div>
      <CardHeader>
        <CardTitle className="truncate">{item.name}</CardTitle>
        {!compact && (brand || wear) && (
          <CardDescription className="truncate">
            {[brand, wear].filter(Boolean).join(' · ')}
          </CardDescription>
        )}
        <CardAction>
          <ColorDots colors={item.colors} />
        </CardAction>
      </CardHeader>
      {selecting ? (
        <button
          type="button"
          aria-pressed={selected}
          aria-label={`Select ${item.name}`}
          className="absolute inset-0 rounded-xl"
          onClick={(event) => onToggleSelect?.(item, event.shiftKey)}
        />
      ) : (
        <Link
          to="/items/$itemId"
          params={{ itemId: item.id }}
          aria-label={item.name}
          className="absolute inset-0 rounded-xl"
        />
      )}
      {!readOnly && !selecting && reached && (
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
    </Card>
  )
}
