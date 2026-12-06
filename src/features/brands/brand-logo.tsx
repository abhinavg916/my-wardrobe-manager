import type { Brand } from '#shared/model/schema.ts'
import { thumbnailUrl } from '@/lib/api/client'
import { cn } from '@/lib/utils'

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
        className={cn('shrink-0 rounded-md border object-cover', className)}
      />
    )
  return (
    <span
      aria-hidden
      className={cn(
        'grid shrink-0 place-items-center rounded-md border bg-muted text-xs text-muted-foreground',
        className,
      )}
    >
      {initialsOf(brand.name)}
    </span>
  )
}
