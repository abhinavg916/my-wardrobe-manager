import type { Item } from '#shared/model/schema.ts'
import { imageUrl, thumbnailUrl } from '@/lib/api/client'
import { cx } from '@/lib/cx'

function MissingPhoto() {
  return (
    <div className="@container absolute inset-0 flex flex-col items-center justify-center gap-2 text-fg-subtle">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="w-2/5 max-w-24"
      >
        <path d="M10 5a2 2 0 1 1 2.8 1.83c-.5.22-.8.7-.8 1.24V9" />
        <path d="M12 9 3.6 15.1c-.6.44-.3 1.4.45 1.4h15.9c.75 0 1.05-.96.45-1.4L12 9Z" />
      </svg>
      <span className="hidden text-[10px] tracking-[0.14em] uppercase @[9rem]:block">No photo</span>
    </div>
  )
}

type ItemVisualProps = {
  item: Pick<Item, 'name' | 'imageIds'>
  size?: 'thumb' | 'full'
  imageId?: string
  swapOnHover?: boolean
  className?: string
}

export function ItemVisual({
  item,
  size = 'thumb',
  imageId,
  swapOnHover = false,
  className,
}: ItemVisualProps) {
  const cover = imageId ?? item.imageIds[0]
  const second = swapOnHover ? item.imageIds[1] : undefined
  const src = (id: string) => (size === 'thumb' ? thumbnailUrl(id) : imageUrl(id))

  return (
    <div className={cx('relative overflow-hidden bg-surface-2', className)}>
      {cover ? (
        <>
          <img
            src={src(cover)}
            alt={item.name}
            loading="lazy"
            draggable={false}
            className="absolute inset-0 size-full object-cover"
          />
          {second && (
            <img
              src={src(second)}
              alt=""
              loading="lazy"
              draggable={false}
              className="absolute inset-0 size-full object-cover opacity-0 transition-opacity duration-300 group-hover:opacity-100"
            />
          )}
        </>
      ) : (
        <MissingPhoto />
      )}
    </div>
  )
}
