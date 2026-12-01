import { Link } from '@tanstack/react-router'
import type { Item, Outfit } from '#shared/model/schema.ts'
import { Stars } from '@/components/ui/rating'
import { cx } from '@/lib/cx'
import { formatRelativeDay, plural } from '@/lib/format'
import { ItemVisual } from '../items/item-visual'
import type { ClosetData } from '../items/use-closet-data'
import { outfitItems, outfitOccasions, outfitTitle, outfitWear } from './outfit-utils'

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

export function outfitStatusLine(outfit: Outfit, items: readonly Item[], data: ClosetData) {
  const wear = outfitWear(outfit.id, data.wearLogs)
  if (wear.count > 0 && wear.lastWorn) {
    return `Worn ${wear.count}× · ${formatRelativeDay(wear.lastWorn)}`
  }
  const onWishlist = items.filter((item) => item.status === 'wishlist').length
  if (onWishlist > 0) return `${plural(onWishlist, 'piece')} still on the wishlist`
  return 'Not worn yet'
}

export function OutfitCard({ outfit, data }: { outfit: Outfit; data: ClosetData }) {
  const items = outfitItems(outfit, data)
  const occasions = outfitOccasions(outfit, data.lookups)
  return (
    <article className="group relative">
      <OutfitCollage
        items={items}
        className="aspect-[4/5] outline-1 outline-transparent transition-[outline-color] group-hover:outline-fg"
      />
      <div className="mt-3 flex flex-col gap-1">
        <div className="flex items-start justify-between gap-3">
          <h3 className="truncate text-[11px] leading-4 tracking-[0.08em] uppercase">
            {outfitTitle(outfit)}
          </h3>
          <Stars value={outfit.rating} size={11} />
        </div>
        <p className="truncate text-[11px] leading-4 text-fg-muted">
          {[plural(items.length, 'piece'), ...occasions].join(' · ')}
        </p>
        <p className="truncate text-[11px] leading-4">{outfitStatusLine(outfit, items, data)}</p>
      </div>
      <Link
        to="/outfits/$outfitId"
        params={{ outfitId: outfit.id }}
        aria-label={outfitTitle(outfit)}
        className="absolute inset-0 outline-offset-4"
      />
    </article>
  )
}
