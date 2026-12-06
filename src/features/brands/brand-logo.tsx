import type { Brand } from '#shared/model/schema.ts'
import { thumbnailUrl } from '@/lib/api/client'
import { cx } from '@/lib/cx'

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .join('')

export function BrandLogo({
  brand,
  className,
}: {
  brand: Pick<Brand, 'name' | 'logoId'>
  className?: string
}) {
  if (brand.logoId)
    return (
      <img
        src={thumbnailUrl(brand.logoId)}
        alt=""
        loading="lazy"
        className={cx('shrink-0 border border-line object-cover', className)}
      />
    )
  return (
    <span
      aria-hidden
      className={cx(
        'grid shrink-0 place-items-center border border-line text-[10px] tracking-[0.1em] text-fg-subtle',
        className,
      )}
    >
      {initialsOf(brand.name)}
    </span>
  )
}
