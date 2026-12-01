import type { Item } from '#shared/model/schema.ts'
import { cx } from '@/lib/cx'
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
      className={cx(
        'grid gap-px bg-line',
        shown.length > 1 ? 'grid-cols-2' : 'grid-cols-1',
        shown.length > 2 ? 'grid-rows-2' : 'grid-rows-1',
        className,
      )}
    >
      {shown.length === 0 && <div className="bg-surface-2" />}
      {shown.map((item, index) => (
        <div
          key={item.id}
          className={cx(
            'relative min-h-0 bg-surface',
            shown.length === 3 && index === 0 && 'row-span-2',
          )}
        >
          <ItemVisual item={item} showNoPhotoMark={false} className="size-full" />
          {extra > 0 && index === shown.length - 1 && (
            <span className="label-caps absolute inset-0 grid place-items-center bg-black/55 text-white">
              +{extra}
            </span>
          )}
        </div>
      ))}
    </div>
  )
}
