import { Link } from '@tanstack/react-router'
import { ExternalLink } from 'lucide-react'
import type { DragEvent } from 'react'
import { useState } from 'react'
import type { Brand, BrandRank } from '#shared/model/schema.ts'
import { BRAND_RANKS } from '#shared/model/schema.ts'
import { BRAND_RANK_NOTES, UNRANKED_NOTE, brandCore } from '#shared/brands/tiers.ts'
import { Badge, Card, CardContent, CardFooter, CardTitle, toneText } from '@/components/ui/display'
import { rankTones } from '@/common/tones'
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tooltip } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import { CoreTag, coreEdge } from './core-tag'
import type { BrandTotal } from '#shared/stats/wear-stats.ts'
import { plural } from '@/lib/format'
import { readOnly } from '@/lib/read-only'
import { hostOf, priceBandLabels, specialtiesOf } from './brand-labels'
import { BrandLogo } from './brand-logo'
import { BrandMenu, useMoveBrand } from './brand-menu'

const BRAND_DRAG = 'application/x-closetmate-brand'

const MAX_SPECIALTIES = 3

export const revealOnHover =
  'opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100 has-data-popup-open:opacity-100'

export function piecesLine(total: BrandTotal | undefined) {
  return [
    total && total.owned > 0 && `${total.owned} owned`,
    total && total.wishlist > 0 && `${total.wishlist} on the wishlist`,
  ]
    .filter(Boolean)
    .join(' · ')
}

export function PriceBandTag({ brand }: { brand: Brand }) {
  if (!brand.priceBand) return null
  return (
    <Badge tone="outline" className="shrink-0">
      {priceBandLabels[brand.priceBand]}
    </Badge>
  )
}

export type TierProps = {
  brands: readonly Brand[]
  totals: ReadonlyMap<string | undefined, BrandTotal>
  usedBy: ReadonlyMap<string, number>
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

function BrandTile({
  brand,
  total,
  used,
  onEdit,
}: {
  brand: Brand
  total: BrandTotal | undefined
  used: number
  onEdit: () => void
}) {
  const specialties = specialtiesOf(brand)
  const core = brandCore(brand)

  return (
    <Card
      size="sm"
      draggable={!readOnly}
      onDragStart={(event) => {
        event.dataTransfer.setData(BRAND_DRAG, brand.id)
        event.dataTransfer.effectAllowed = 'move'
      }}
      className={cn(
        'group relative',
        !readOnly && 'active:cursor-grabbing',
        core && 'border-l-4',
        coreEdge(core),
      )}
    >
      <CardContent className="flex items-start gap-3">
        <BrandLogo brand={brand} className="size-10" />
        <div className="flex min-w-0 flex-col gap-1">
          <CardTitle className="line-clamp-2">{brand.name}</CardTitle>
          <CoreTag core={core} />
        </div>
      </CardContent>
      {specialties.length > 0 && (
        <CardContent>
          <p className="line-clamp-2 text-muted-foreground">
            {specialties.slice(0, MAX_SPECIALTIES).join(' · ')}
          </p>
        </CardContent>
      )}
      <CardFooter className="mt-auto gap-2">
        <PriceBandTag brand={brand} />
        <span className="mr-auto truncate text-xs text-muted-foreground">{piecesLine(total)}</span>
        {!readOnly && (
          <div className={`relative z-10 ${revealOnHover}`}>
            <BrandMenu brand={brand} used={used} onEdit={onEdit} />
          </div>
        )}
      </CardFooter>
      <Link
        to="/brands/$brandId"
        params={{ brandId: brand.id }}
        aria-label={brand.name}
        draggable={false}
        className="absolute inset-0 rounded-xl"
      />
    </Card>
  )
}

const tierNote = (rank: BrandRank | undefined) => (rank ? BRAND_RANK_NOTES[rank] : UNRANKED_NOTE)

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

export function TierList({ brands, totals, usedBy, onEdit }: TierProps) {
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
          <div className="-m-2 grid grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-4 rounded-2xl p-2 transition-colors group-data-over/tier:bg-muted">
            {row.brands.map((brand) => (
              <BrandTile
                key={brand.id}
                brand={brand}
                total={totals.get(brand.id)}
                used={usedBy.get(brand.id) ?? 0}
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

export function WebsiteLink({ url, className }: { url: string; className?: string }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      className={cn(
        'inline-flex max-w-full items-center gap-1 text-muted-foreground underline-offset-4 hover:text-foreground hover:underline',
        className,
      )}
    >
      <span className="truncate">{hostOf(url)}</span>
      <ExternalLink className="size-3.5 shrink-0" />
    </a>
  )
}
