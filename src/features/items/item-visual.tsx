import { ImageOff } from 'lucide-react'
import type { Color, Item } from '#shared/schema.ts'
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
          className={index === 0 ? 'flex-[3]' : 'flex-1'}
          style={{ background: swatchBackground(color) }}
        />
      ))}
      <div className="absolute inset-0 bg-linear-to-t from-black/25 via-transparent to-white/10" />
    </div>
  )
}

type ItemVisualProps = {
  item: Pick<Item, 'name' | 'colors' | 'imageIds'>
  size?: 'thumb' | 'full'
  imageId?: string
  className?: string
}

export function ItemVisual({ item, size = 'thumb', imageId, className }: ItemVisualProps) {
  const cover = imageId ?? item.imageIds[0]
  return (
    <div className={cx('relative overflow-hidden bg-surface-2', className)}>
      {cover ? (
        <img
          src={size === 'thumb' ? thumbnailUrl(cover) : imageUrl(cover)}
          alt={item.name}
          loading="lazy"
          draggable={false}
          className="absolute inset-0 size-full object-cover"
        />
      ) : (
        <>
          <ColorBands colors={item.colors} />
          <ImageOff
            size={16}
            aria-label="No photo"
            className="absolute right-2.5 bottom-2.5 text-white/80 drop-shadow"
          />
        </>
      )}
    </div>
  )
}
