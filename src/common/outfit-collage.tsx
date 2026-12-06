import type { Item } from '#shared/model/schema.ts'
import { cn } from '@/lib/utils'
import { ItemVisual } from './item-visual'

export function OutfitCollage({
  items,
  className,
}: {
  items: readonly Item[]
  className?: string
}) {
  const shown = items.slice(0, 4)
  const extra = items.length - shown.length
  return (
    <div
      className={cn(
        'grid gap-px overflow-hidden rounded-lg bg-border',
        shown.length > 1 ? 'grid-cols-2' : 'grid-cols-1',
        shown.length > 2 ? 'grid-rows-2' : 'grid-rows-1',
        className,
      )}
    >
      {shown.length === 0 && <div className="bg-muted" />}
      {shown.map((item, index) => (
        <div
          key={item.id}
          className={cn(
            'relative min-h-0 bg-card',
            shown.length === 3 && index === 0 && 'row-span-2',
          )}
        >
          <ItemVisual item={item} className="size-full rounded-none" />
          {extra > 0 && index === shown.length - 1 && (
            <span className="absolute inset-0 grid place-items-center bg-black/55 text-sm font-medium text-white">
              +{extra}
            </span>
          )}
        </div>
      ))}
    </div>
  )
}
