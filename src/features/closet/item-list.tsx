import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import { Check, Shirt, ShoppingBag } from 'lucide-react'
import type { Item } from '#shared/model/schema.ts'
import { wearStatsFor } from '#shared/stats/wear-stats.ts'
import { IconButton } from '@/components/ui/button'
import { Badge } from '@/components/ui/display'
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatPrice, formatRelativeDay } from '@/lib/format'
import { readOnly } from '@/lib/read-only'
import { cn } from '@/lib/utils'
import type { ClosetData } from '@/common/closet-data'
import { colorLabel, ColorDots } from '@/common/colors'
import { ItemVisual } from '@/common/item-visual'
import { statusLabels, statusTones } from '@/common/labels'
import type { ItemActions } from './item-actions'
import { ItemMenu } from './item-actions'
import type { Shelf } from './filtering'
import { ShelfTitle } from './shelf-title'

const headCell =
  'sticky top-0 z-10 bg-background after:absolute after:inset-x-0 after:bottom-0 after:h-px after:bg-border'

const revealOnHover =
  'opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100 has-data-popup-open:opacity-100'

function wearCell(item: Item, data: ClosetData) {
  if (item.status === 'wishlist') {
    if (item.price === undefined) return undefined
    return item.quantity > 1
      ? `${formatPrice(item.price)} × ${item.quantity}`
      : formatPrice(item.price)
  }
  const stats = wearStatsFor(data.wearIndex, item.id)
  if (stats.count === 0) return undefined
  return [`${stats.count}×`, stats.lastWorn && formatRelativeDay(stats.lastWorn)]
    .filter(Boolean)
    .join(' · ')
}

type ItemRowProps = {
  item: Item
  data: ClosetData
  actions: ItemActions
  onEdit: (item: Item) => void
  onWear: (item: Item) => void
  selecting: boolean
  selected: boolean
  onToggleSelect: (item: Item, range: boolean) => void
  showLastColumn: boolean
  lastCell: string | undefined
}

function ItemRow({
  item,
  data,
  actions,
  onEdit,
  onWear,
  selecting,
  selected,
  onToggleSelect,
  showLastColumn,
  lastCell,
}: ItemRowProps) {
  const [reached, setReached] = useState(false)
  const reach = () => setReached(true)
  const badge = item.status === 'active' || item.status === 'wishlist' ? undefined : item.status
  const main = item.colors[0]
  return (
    <TableRow
      data-state={selected ? 'selected' : undefined}
      onClick={selecting ? (event) => onToggleSelect(item, event.shiftKey) : undefined}
      className={cn('group', selecting && 'cursor-pointer')}
      onPointerEnter={reach}
      onFocus={reach}
    >
      <TableCell>
        <div className="flex items-center gap-3">
          {selecting && (
            <span
              aria-hidden
              className={cn(
                'grid size-5 shrink-0 place-items-center rounded-md border bg-background',
                selected && 'border-primary bg-primary text-primary-foreground',
              )}
            >
              {selected && <Check className="size-3.5" strokeWidth={3} />}
            </span>
          )}
          <ItemVisual item={item} className="aspect-[2/3] w-9 shrink-0 rounded-md" />
          {selecting ? (
            <button
              type="button"
              aria-pressed={selected}
              className="truncate text-left font-medium"
            >
              {item.name}
            </button>
          ) : (
            <Link
              to="/items/$itemId"
              params={{ itemId: item.id }}
              className="truncate font-medium underline-offset-4 hover:underline"
            >
              {item.name}
            </Link>
          )}
          {badge && (
            <Badge tone={statusTones[badge]} className="shrink-0">
              {statusLabels[badge]}
            </Badge>
          )}
        </div>
      </TableCell>
      <TableCell>
        {main && (
          <div className="flex items-center gap-2">
            <ColorDots colors={item.colors} />
            <span className="truncate text-muted-foreground">{colorLabel(main)}</span>
          </div>
        )}
      </TableCell>
      <TableCell className="truncate">
        {item.brandId && data.lookups.brands.get(item.brandId)?.name}
      </TableCell>
      {showLastColumn && (
        <TableCell className="truncate text-muted-foreground tabular-nums">{lastCell}</TableCell>
      )}
      {!readOnly && (
        <TableCell>
          {!selecting && reached && (
            <div className={cn('flex justify-end gap-1', revealOnHover)}>
              {item.status === 'wishlist' && (
                <IconButton
                  icon={ShoppingBag}
                  label="Mark as bought"
                  title="Mark as bought"
                  variant="ghost"
                  onClick={() => actions.setStatus(item, 'active')}
                />
              )}
              {item.status === 'active' && (
                <IconButton
                  icon={Shirt}
                  label="Wear today"
                  title="Wear today"
                  variant="ghost"
                  onClick={() => onWear(item)}
                />
              )}
              <ItemMenu item={item} actions={actions} onEdit={() => onEdit(item)} />
            </div>
          )}
        </TableCell>
      )}
    </TableRow>
  )
}

type ItemListProps = {
  shelves: readonly Shelf[]
  showShelfTitles: boolean
  data: ClosetData
  actions: ItemActions
  onEdit: (item: Item) => void
  onWear: (item: Item) => void
  wishlist: boolean
  selecting: boolean
  selectedIds: ReadonlySet<string>
  onToggleSelect: (item: Item, range: boolean) => void
}

export function ItemList({
  shelves,
  showShelfTitles,
  data,
  actions,
  onEdit,
  onWear,
  wishlist,
  selecting,
  selectedIds,
  onToggleSelect,
}: ItemListProps) {
  const items = shelves.flatMap((shelf) => shelf.items)
  const lastColumn = new Map(items.map((item) => [item.id, wearCell(item, data)]))
  const showLastColumn = [...lastColumn.values()].some(Boolean)
  const columns = 3 + (showLastColumn ? 1 : 0) + (readOnly ? 0 : 1)
  return (
    <table className="w-full table-fixed caption-bottom text-sm">
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead className={headCell}>Piece</TableHead>
          <TableHead className={`${headCell} w-56`}>Colour</TableHead>
          <TableHead className={`${headCell} w-44`}>Brand</TableHead>
          {showLastColumn && (
            <TableHead className={`${headCell} w-40`}>{wishlist ? 'Price' : 'Worn'}</TableHead>
          )}
          {!readOnly && <TableHead className={`${headCell} w-28`} aria-label="Actions" />}
        </TableRow>
      </TableHeader>
      {shelves.map((shelf) => (
        <TableBody key={shelf.category?.id ?? 'other'}>
          {showShelfTitles && (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={columns} className="pt-8 pb-3">
                <ShelfTitle shelf={shelf} wishlist={wishlist} />
              </TableCell>
            </TableRow>
          )}
          {shelf.items.map((item) => (
            <ItemRow
              key={item.id}
              item={item}
              data={data}
              actions={actions}
              onEdit={onEdit}
              onWear={onWear}
              selecting={selecting}
              selected={selectedIds.has(item.id)}
              onToggleSelect={onToggleSelect}
              showLastColumn={showLastColumn}
              lastCell={lastColumn.get(item.id)}
            />
          ))}
        </TableBody>
      ))}
    </table>
  )
}
