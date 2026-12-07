import { useQuery } from '@tanstack/react-query'
import type { Item } from '#shared/model/schema.ts'
import { imageUrl, thumbnailUrl } from '@/lib/api/client'
import { categoriesQuery } from '@/lib/api/queries'
import { cn } from '@/lib/utils'
import { GARMENT_OUTLINES, garmentOutline } from './garment-outlines'

function MissingPhoto({ categoryId }: { categoryId?: string }) {
  const { data: categories } = useQuery(categoriesQuery)
  const category = categories?.find((entry) => entry.id === categoryId)
  return (
    <div className="@container absolute inset-0 flex flex-col items-center justify-center gap-2 text-muted-foreground">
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
        {GARMENT_OUTLINES[garmentOutline(category)].map((path) => (
          <path key={path} d={path} />
        ))}
      </svg>
      <span className="hidden text-xs @[9rem]:block">No photo</span>
    </div>
  )
}

type ItemVisualProps = {
  item: Pick<Item, 'name' | 'imageIds'> & { categoryId?: string }
  size?: 'thumb' | 'full'
  imageId?: string
  swapOnHover?: boolean
  natural?: boolean
  className?: string
}

export function ItemVisual({
  item,
  size = 'thumb',
  imageId,
  swapOnHover = false,
  natural = false,
  className,
}: ItemVisualProps) {
  const cover = imageId ?? item.imageIds[0]
  const second = swapOnHover ? item.imageIds[1] : undefined
  const src = (id: string) => (size === 'thumb' ? thumbnailUrl(id) : imageUrl(id))

  if (natural && cover) {
    return (
      <div className={cn('relative overflow-hidden rounded-lg bg-muted', className)}>
        <img src={src(cover)} alt={item.name} draggable={false} className="block h-auto w-full" />
      </div>
    )
  }

  return (
    <div className={cn('relative overflow-hidden rounded-lg bg-muted', className)}>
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
        <MissingPhoto categoryId={item.categoryId} />
      )}
    </div>
  )
}
