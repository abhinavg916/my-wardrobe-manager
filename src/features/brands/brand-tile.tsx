import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import type { Brand, Item } from '#shared/model/schema.ts'
import { brandCore } from '#shared/brands/tiers.ts'
import { guideFor, worthPayingFor } from '#shared/brands/labels.ts'
import type { BrandTotal } from '#shared/stats/wear-stats.ts'
import { Badge } from '@/components/ui/display'
import { HoverCard } from '@/components/ui/hover-card'
import { thumbnailUrl } from '@/lib/api/client'
import { formatPrice } from '@/lib/format'
import { readOnly } from '@/lib/read-only'
import { cn } from '@/lib/utils'
import { ItemVisual } from '@/common/item-visual'
import { rankTones } from '@/common/tones'
import { priceBandRange } from './brand-labels'
import { BrandLogo } from './brand-logo'
import { BrandMenu } from './brand-menu'
import { PriceBandTag, WebsiteLink, piecesLine, revealOnHover, tierNote } from './brand-parts'
import { CategoryLink } from './core-tag'
import type { EntryMatch } from './known-for'
import { entryText, orderedEntries } from './known-for'

export const BRAND_DRAG = 'application/x-closetmate-brand'

const MAX_THUMBS = 6

const MAX_SPECIALTIES = 4

const statusOrder: Record<Item['status'], number> = {
  active: 0,
  laundry: 0,
  stored: 1,
  wishlist: 2,
  retired: 3,
}

function brandPieces(brand: Brand, items: readonly Item[]) {
  return items
    .filter((item) => item.brandId === brand.id && item.status !== 'retired')
    .sort(
      (a, b) =>
        statusOrder[a.status] - statusOrder[b.status] ||
        Number(b.imageIds.length > 0) - Number(a.imageIds.length > 0),
    )
}

function BrandPreview({
  brand,
  total,
  items,
  match,
}: {
  brand: Brand
  total: BrandTotal | undefined
  items: readonly Item[]
  match: EntryMatch | undefined
}) {
  const core = brandCore(brand)
  const entries = orderedEntries(brand, match)
  const pieces = brandPieces(brand, items)
  const better = worthPayingFor(guideFor(brand))

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <BrandLogo brand={brand} className="size-10 text-xs" />
        <div className="flex min-w-0 flex-col gap-1">
          <p className="truncate font-heading font-medium">{brand.name}</p>
          <CategoryLink core={core} />
        </div>
      </div>

      <div className="flex flex-col gap-1.5 text-xs text-muted-foreground">
        <div className="flex items-center gap-2">
          {brand.rank && <Badge tone={rankTones[brand.rank]}>{brand.rank}</Badge>}
          {tierNote(brand.rank).short}
        </div>
        {brand.priceBand && (
          <div className="flex items-center gap-2">
            <PriceBandTag brand={brand} />
            {priceBandRange(brand.priceBand, core)}
          </div>
        )}
      </div>

      {entries.length > 0 && (
        <div className="flex flex-col gap-1">
          <ul className="flex flex-col gap-1">
            {entries.slice(0, MAX_SPECIALTIES).map((entry, index) => (
              <li
                key={`${entryText(entry)}-${index}`}
                className={cn(match && !match(entry) && 'text-muted-foreground')}
              >
                {entryText(entry)}
              </li>
            ))}
          </ul>
          {entries.length > MAX_SPECIALTIES && (
            <p className="text-xs text-muted-foreground">
              Also {entries.slice(MAX_SPECIALTIES).map(entryText).join(' · ')}
            </p>
          )}
        </div>
      )}

      {better.length > 0 && (
        <p className="text-xs">
          <span className="text-muted-foreground">Worth paying for: </span>
          {better.map((line) => line.name).join(' · ')}
        </p>
      )}

      {brand.notes && (
        <p className="line-clamp-3 text-xs whitespace-pre-line text-muted-foreground">
          {brand.notes}
        </p>
      )}

      {pieces.length > 0 && (
        <div className="flex flex-col gap-2">
          <div className="grid grid-cols-6 gap-1">
            {pieces.slice(0, MAX_THUMBS).map((item) => (
              <ItemVisual key={item.id} item={item} className="aspect-[2/3] rounded-md" />
            ))}
          </div>
          <div className="flex items-baseline justify-between gap-3 text-xs">
            <span>{piecesLine(total)}</span>
            {total && total.spent > 0 && (
              <span className="text-muted-foreground tabular-nums">
                {formatPrice(total.spent)} spent
              </span>
            )}
          </div>
        </div>
      )}

      {brand.website && <WebsiteLink url={brand.website} className="text-xs" />}
    </div>
  )
}

export function BrandLogoTile({
  brand,
  total,
  used,
  items,
  match,
  onEdit,
}: {
  brand: Brand
  total: BrandTotal | undefined
  used: number
  items: readonly Item[]
  match?: EntryMatch
  onEdit: () => void
}) {
  const [open, setOpen] = useState(false)
  const owned = total?.owned ?? 0
  const wishlist = total?.wishlist ?? 0

  return (
    <div
      draggable={!readOnly}
      onDragStart={(event) => {
        setOpen(false)
        event.dataTransfer.setData(BRAND_DRAG, brand.id)
        event.dataTransfer.effectAllowed = 'move'
      }}
      className={cn('group relative size-24', !readOnly && 'active:cursor-grabbing')}
    >
      <HoverCard
        open={open}
        onOpenChange={setOpen}
        trigger={
          <Link
            to="/brands/$brandId"
            params={{ brandId: brand.id }}
            aria-label={brand.name}
            draggable={false}
            className="block size-full overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10 transition-shadow outline-none hover:shadow-md focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {brand.logoId ? (
              <img
                src={thumbnailUrl(brand.logoId)}
                alt=""
                loading="lazy"
                draggable={false}
                className="size-full object-cover"
              />
            ) : (
              <span className="grid size-full place-items-center bg-muted p-2 text-center text-sm leading-tight font-medium">
                {brand.name}
              </span>
            )}
          </Link>
        }
      >
        <BrandPreview brand={brand} total={total} items={items} match={match} />
      </HoverCard>
      {(owned > 0 || wishlist > 0) && (
        <Badge
          overlay
          tone={owned > 0 ? 'neutral' : 'violet'}
          className="pointer-events-none top-auto right-1.5 bottom-1.5 left-auto"
        >
          {owned > 0 ? owned : wishlist}
        </Badge>
      )}
      {!readOnly && (
        <div
          className={cn(
            'absolute top-1 right-1 z-10 rounded-lg bg-background shadow-sm',
            revealOnHover,
          )}
        >
          <BrandMenu brand={brand} used={used} onEdit={onEdit} />
        </div>
      )}
    </div>
  )
}
