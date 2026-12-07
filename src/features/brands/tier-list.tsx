import { Link } from '@tanstack/react-router'
import type { DragEvent } from 'react'
import { useState } from 'react'
import type { Brand, BrandRank, Item } from '#shared/model/schema.ts'
import { BRAND_RANKS } from '#shared/model/schema.ts'
import { brandCore } from '#shared/brands/tiers.ts'
import { Badge, toneText } from '@/components/ui/display'
import { rankTones } from '@/common/tones'
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tooltip } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import { CoreTag } from './core-tag'
import type { BrandTotal } from '#shared/stats/wear-stats.ts'
import { plural } from '@/lib/format'
import { readOnly } from '@/lib/read-only'
import { specialtiesOf } from './brand-labels'
import { BrandLogo } from './brand-logo'
import { BrandMenu, useMoveBrand } from './brand-menu'
import { PriceBandTag, WebsiteLink, piecesLine, revealOnHover, tierNote } from './brand-parts'
import { BRAND_DRAG, BrandLogoTile } from './brand-tile'

export type TierProps = {
  brands: readonly Brand[]
  totals: ReadonlyMap<string | undefined, BrandTotal>
  usedBy: ReadonlyMap<string, number>
  items: readonly Item[]
  onEdit: (brand: Brand) => void
}

function tierRows(brands: readonly Brand[]) {
  return [...BRAND_RANKS, undefined]
    .map((rank) => ({
      rank,
      brands: brands
        .filter((brand) => brand.rank === rank)
        .sort((a, b) => a.name.localeCompare(b.name)),
    }))
    .filter((row) => row.brands.length > 0)
}

function TierPoints({ rank }: { rank: BrandRank | undefined }) {
  return (
    <ul className="flex flex-col gap-1 py-1 font-normal">
      {tierNote(rank).points.map((point) => (
        <li key={point}>{point}</li>
      ))}
    </ul>
  )
}

export function TierBadge({
  rank,
  compact = false,
}: {
  rank: BrandRank | undefined
  compact?: boolean
}) {
  return (
    <Tooltip
      side="bottom"
      content={
        compact ? (
          <div className="flex flex-col gap-1">
            <span className="font-medium">{tierNote(rank).short}</span>
            <TierPoints rank={rank} />
          </div>
        ) : (
          <TierPoints rank={rank} />
        )
      }
    >
      <span
        tabIndex={0}
        className="relative z-10 inline-flex max-w-full items-center gap-2 outline-offset-4"
      >
        {rank ? (
          <Badge tone={rankTones[rank]} className="shrink-0">
            {rank}
          </Badge>
        ) : (
          <span className="shrink-0 text-xs leading-4 text-muted-foreground">Not ranked</span>
        )}
        {!compact && (
          <span className="truncate text-xs leading-5 text-muted-foreground underline decoration-muted-foreground/40 decoration-dotted underline-offset-4">
            {tierNote(rank).short}
          </span>
        )}
      </span>
    </Tooltip>
  )
}

function TierHeading({
  rank,
  count,
  large,
}: {
  rank: BrandRank | undefined
  count: number
  large: boolean
}) {
  const note = tierNote(rank)
  return (
    <Tooltip side="right" content={<TierPoints rank={rank} />}>
      <div tabIndex={0} className="flex flex-col gap-2 outline-offset-4">
        {rank ? (
          <span
            className={cn(
              'leading-none font-semibold tracking-tight',
              large ? 'text-4xl' : 'text-2xl',
              rank === 'E' ? 'text-muted-foreground' : toneText[rankTones[rank]],
            )}
          >
            {rank}
          </span>
        ) : (
          <span className="pt-1 text-sm font-medium">Not ranked</span>
        )}
        <span className="text-xs leading-4 text-foreground underline decoration-muted-foreground/40 decoration-dotted underline-offset-4">
          {note.short}
        </span>
        <span className="text-xs text-muted-foreground">{plural(count, 'brand')}</span>
      </div>
    </Tooltip>
  )
}

const draggedBrand = (event: DragEvent) => event.dataTransfer.types.includes(BRAND_DRAG)

export function TierList({ brands, totals, usedBy, items, onEdit }: TierProps) {
  const moveBrand = useMoveBrand()
  const [over, setOver] = useState<string | null>(null)

  return (
    <div className="flex flex-col gap-12">
      {tierRows(brands).map((row) => (
        <section
          key={row.rank ?? 'unranked'}
          data-over={over === (row.rank ?? 'unranked') || undefined}
          onDragOver={(event) => {
            if (readOnly || !draggedBrand(event)) return
            event.preventDefault()
            event.dataTransfer.dropEffect = 'move'
            setOver(row.rank ?? 'unranked')
          }}
          onDragLeave={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(null)
          }}
          onDrop={(event) => {
            event.preventDefault()
            setOver(null)
            const id = event.dataTransfer.getData(BRAND_DRAG)
            const brand = brands.find((entry) => entry.id === id)
            if (brand) moveBrand(brand, row.rank)
          }}
          className="group/tier grid grid-cols-[8rem_minmax(0,1fr)] gap-8 border-t pt-6 first:border-t-0 first:pt-0"
        >
          <header>
            <TierHeading rank={row.rank} count={row.brands.length} large />
          </header>
          <div className="-m-2 flex flex-wrap content-start gap-3 rounded-2xl p-2 transition-colors group-data-over/tier:bg-muted">
            {row.brands.map((brand) => (
              <BrandLogoTile
                key={brand.id}
                brand={brand}
                total={totals.get(brand.id)}
                used={usedBy.get(brand.id) ?? 0}
                items={items}
                onEdit={() => onEdit(brand)}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}

export const headCell =
  'sticky top-0 z-10 bg-background after:absolute after:inset-x-0 after:bottom-0 after:h-px after:bg-border'

export const tableClass = 'w-full table-fixed caption-bottom text-sm'

export function TierTable({ brands, totals, usedBy, onEdit }: TierProps) {
  return (
    <table className={tableClass}>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead className={`${headCell} w-32`}>Tier</TableHead>
          <TableHead className={`${headCell} w-52`}>Brand</TableHead>
          <TableHead className={`${headCell} w-28`}>Category</TableHead>
          <TableHead className={`${headCell} w-24`}>Price</TableHead>
          <TableHead className={headCell}>Known for</TableHead>
          <TableHead className={`${headCell} w-36`}>Pieces</TableHead>
          <TableHead className={`${headCell} w-44`}>Website</TableHead>
          {!readOnly && <TableHead className={`${headCell} w-12`} aria-label="Actions" />}
        </TableRow>
      </TableHeader>
      {tierRows(brands).map((row) => (
        <TableBody key={row.rank ?? 'unranked'} className="border-t first-of-type:border-t-0">
          {row.brands.map((brand, index) => (
            <TableRow key={brand.id} className="group align-top">
              {index === 0 && (
                <TableHead
                  scope="rowgroup"
                  rowSpan={row.brands.length}
                  className="h-auto bg-background py-2 align-top whitespace-normal"
                >
                  <div className="sticky top-10">
                    <TierHeading rank={row.rank} count={row.brands.length} large={false} />
                  </div>
                </TableHead>
              )}
              <TableCell>
                <Link
                  to="/brands/$brandId"
                  params={{ brandId: brand.id }}
                  className="group/name flex items-center gap-3"
                >
                  <BrandLogo brand={brand} className="size-7 text-[9px]" />
                  <span className="truncate font-medium underline-offset-4 group-hover/name:underline">
                    {brand.name}
                  </span>
                </Link>
              </TableCell>
              <TableCell>
                <CoreTag core={brandCore(brand)} />
              </TableCell>
              <TableCell>
                <PriceBandTag brand={brand} />
              </TableCell>
              <TableCell className="whitespace-normal text-muted-foreground">
                {specialtiesOf(brand).join(' · ')}
              </TableCell>
              <TableCell className="whitespace-normal">
                {piecesLine(totals.get(brand.id))}
              </TableCell>
              <TableCell>{brand.website && <WebsiteLink url={brand.website} />}</TableCell>
              {!readOnly && (
                <TableCell className="text-right">
                  <div className={revealOnHover}>
                    <BrandMenu
                      brand={brand}
                      used={usedBy.get(brand.id) ?? 0}
                      onEdit={() => onEdit(brand)}
                    />
                  </div>
                </TableCell>
              )}
            </TableRow>
          ))}
        </TableBody>
      ))}
    </table>
  )
}
