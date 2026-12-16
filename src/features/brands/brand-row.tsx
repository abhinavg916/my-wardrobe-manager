import { ExternalLink } from 'lucide-react'
import type { Brand } from '#shared/model/schema.ts'
import type { BrandTotal } from '#shared/stats/wear-stats.ts'
import { IconButton } from '@/components/ui/button'
import { Tooltip } from '@/components/ui/tooltip'
import { readOnly } from '@/lib/read-only'
import { cn } from '@/lib/utils'
import { hostOf } from './brand-labels'
import { BrandMenu } from './brand-menu'
import { piecesLine, revealOnHover } from './brand-parts'
import type { EntryMatch } from './known-for'
import { KnownForList } from './known-for'

export const actionsWidth = readOnly ? 'w-12' : 'w-20'

export function KnownForCell({ brand, match }: { brand: Brand; match?: EntryMatch }) {
  return (
    <div className="flex flex-col gap-1.5">
      {brand.knownFor.length > 0 && <KnownForList brand={brand} match={match} />}
      {brand.notes && <p className="text-xs text-muted-foreground">{brand.notes}</p>}
    </div>
  )
}

export function PiecesCount({ total }: { total: BrandTotal | undefined }) {
  const owned = total?.owned ?? 0
  const wishlist = total?.wishlist ?? 0
  if (owned === 0 && wishlist === 0) return null
  return (
    <Tooltip content={piecesLine(total)}>
      <span tabIndex={0} className={cn('tabular-nums', owned === 0 && 'text-violet')}>
        {owned > 0 ? owned : wishlist}
      </span>
    </Tooltip>
  )
}

export function Count({ value }: { value: number }) {
  return value > 0 ? <span className="tabular-nums">{value}</span> : null
}

export function RowActions({
  brand,
  used,
  onEdit,
}: {
  brand: Brand
  used: number
  onEdit: () => void
}) {
  return (
    <div className={cn('flex justify-end gap-0.5', revealOnHover)}>
      {brand.website && (
        <Tooltip content={hostOf(brand.website)}>
          <IconButton
            size="sm"
            icon={ExternalLink}
            label={`Open ${hostOf(brand.website)}`}
            nativeButton={false}
            render={<a href={brand.website} target="_blank" rel="noreferrer" />}
          />
        </Tooltip>
      )}
      {!readOnly && <BrandMenu brand={brand} used={used} onEdit={onEdit} />}
    </div>
  )
}
