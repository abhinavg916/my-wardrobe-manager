import { ImageOff } from 'lucide-react'
import type { Color, Item } from '#shared/model/schema.ts'
import { imageUrl, thumbnailUrl } from '@/lib/api/client'
import { cx } from '@/lib/cx'
import { swatchBackground } from './colors'

const fallbackColor: Pick<Color, 'family'> = { family: 'grey' }

function ColorBands({ colors }: { colors: readonly Color[] }) {
  const bands = colors.length > 0 ? colors.slice(0, 4) : [fallbackColor]
  return (
    <div className="absolute inset-0 flex">
      {bands.map((color, index) => (
        <div
          key={index}
          className={index === 0 ? 'flex-3' : 'flex-1'}
          style={{ background: swatchBackground(color) }}
        />
      ))}
    </div>
  )
}

type ItemVisualProps = {
  item: Pick<Item, 'name' | 'colors' | 'imageIds'>
  size?: 'thumb' | 'full'
  imageId?: string
  swapOnHover?: boolean
  showNoPhotoMark?: boolean
  className?: string
}

export function ItemVisual({
  item,
  size = 'thumb',
  imageId,
  swapOnHover = false,
  showNoPhotoMark = true,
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
        <>
          <ColorBands colors={item.colors} />
          {showNoPhotoMark && (
            <ImageOff
              size={14}
              strokeWidth={1.5}
              aria-label="No photo"
              className="absolute right-3 bottom-3 text-white mix-blend-difference"
            />
          )}
        </>
      )}
    </div>
  )
}
