import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import { BRAND_CORE_LABELS, brandCore } from '#shared/brands/tiers.ts'
import { guideFor } from '#shared/brands/labels.ts'
import { ArrowLeft, ExternalLink, Pencil, Stamp } from 'lucide-react'
import { useState } from 'react'
import type { Item } from '#shared/model/schema.ts'
import { isOwned } from '#shared/stats/wear-stats.ts'
import { EmptyState, Page } from '@/components/layout/page'
import { buttonClasses, IconButton } from '@/components/ui/button'
import { SegmentedControl } from '@/components/ui/choice'
import { cn } from '@/lib/utils'
import { plural } from '@/lib/format'
import { readOnly } from '@/lib/read-only'
import type { ClosetData } from '@/common/closet-data'
import { useClosetData } from '@/common/closet-data'
import { ColorDots } from '@/common/colors'
import type { Density } from '@/common/density'
import { densityGrids, densityOptions, densityParam } from '@/common/density'
import { ItemVisual } from '@/common/item-visual'
import { BrandDialog } from './brand-dialog'
import {
  Badge,
  Card,
  CardAction,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/display'
import { priceBandLabels } from './brand-labels'
import { LabelGuide, LineSheet } from './label-guide'

const hostOf = (url: string) => new URL(url).hostname.replace(/^www\d?\./, '')

function BrandItem({ item, data, compact }: { item: Item; data: ClosetData; compact: boolean }) {
  const category = data.lookups.categories.get(item.categoryId)?.name
  return (
    <Card size="sm" className="relative pt-0">
      <ItemVisual item={item} swapOnHover className="aspect-[2/3] rounded-none" />
      <CardHeader>
        <CardTitle className="truncate">{item.name}</CardTitle>
        {!compact && category && <CardDescription className="truncate">{category}</CardDescription>}
        <CardAction>
          <ColorDots colors={item.colors} />
        </CardAction>
      </CardHeader>
      <Link
        to="/items/$itemId"
        params={{ itemId: item.id }}
        aria-label={item.name}
        className="absolute inset-0 rounded-xl"
      />
    </Card>
  )
}

function ItemGrid({
  title,
  items,
  data,
  density,
}: {
  title: string
  items: readonly Item[]
  data: ClosetData
  density: Density
}) {
  if (items.length === 0) return null
  return (
    <section className="flex flex-col gap-6">
      <header className="flex items-baseline justify-between">
        <h2 className="font-heading text-base font-medium">{title}</h2>
        <span className="text-xs text-muted-foreground">{plural(items.length, 'piece')}</span>
      </header>
      <div className={cn('grid', densityGrids[density])}>
        {items.map((item) => (
          <BrandItem key={item.id} item={item} data={data} compact={density === 'compact'} />
        ))}
      </div>
    </section>
  )
}

export function BrandPage({ brandId }: { brandId: string }) {
  const data = useClosetData()
  const navigate = useNavigate()
  const search = useSearch({ from: '/brands/$brandId' })
  const density: Density = search.density ?? 'default'
  const brand = data.lookups.brands.get(brandId)
  const [editing, setEditing] = useState(false)
  const back = (
    <IconButton
      icon={ArrowLeft}
      label="All brands"
      onClick={() => void navigate({ to: '/brands' })}
    />
  )

  if (!brand) {
    return (
      <Page title="Brand not found" leading={back}>
        <EmptyState
          icon={Stamp}
          title="Brand not found"
          description="It may have been deleted."
          action={
            <Link to="/brands" className={buttonClasses('secondary')}>
              All brands
            </Link>
          }
        />
      </Page>
    )
  }

  const order = new Map(data.categories.map((category, index) => [category.id, index]))
  const pieces = data.items
    .filter((item) => item.brandId === brand.id && item.status !== 'retired')
    .sort(
      (a, b) =>
        (order.get(a.categoryId) ?? 0) - (order.get(b.categoryId) ?? 0) ||
        a.name.localeCompare(b.name),
    )
  const owned = pieces.filter(isOwned)
  const wishlist = pieces.filter((item) => item.status === 'wishlist')

  const core = brandCore(brand)
  const guide = guideFor(brand)
  const showLine = (line: string | undefined) =>
    void navigate({
      to: '/brands/$brandId',
      params: { brandId },
      search: (previous) => ({ ...previous, line }),
      replace: true,
    })
  return (
    <Page
      width="full"
      title={brand.name}
      subtitle={[
        brand.rank && `${brand.rank} tier`,
        core && BRAND_CORE_LABELS[core],
        brand.priceBand && priceBandLabels[brand.priceBand],
        owned.length > 0 && `${owned.length} owned`,
        wishlist.length > 0 && `${wishlist.length} on the wishlist`,
      ]
        .filter(Boolean)
        .join(' · ')}
      leading={back}
      actions={
        <>
          {brand.website && (
            <a
              href={brand.website}
              target="_blank"
              rel="noreferrer"
              className={buttonClasses('ghost')}
            >
              {hostOf(brand.website)}
              <ExternalLink />
            </a>
          )}
          {!readOnly && (
            <IconButton icon={Pencil} label="Edit brand" onClick={() => setEditing(true)} />
          )}
          <SegmentedControl
            aria-label="Cards per row"
            iconOnly
            options={densityOptions}
            value={density}
            onValueChange={(next) =>
              void navigate({
                to: '/brands/$brandId',
                params: { brandId },
                search: { density: densityParam(next) },
                replace: true,
              })
            }
          />
        </>
      }
    >
      <div className="flex flex-col gap-14">
        {(brand.knownFor.length > 0 || brand.notes) && (
          <section className="flex max-w-3xl flex-col gap-4">
            {brand.knownFor.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {brand.knownFor.map((strength, index) => (
                  <Badge key={`${strength.segment}-${index}`} tone="outline">
                    {strength.segment}
                    {strength.specialty && (
                      <span className="text-muted-foreground"> · {strength.specialty}</span>
                    )}
                  </Badge>
                ))}
              </div>
            )}
            {brand.notes && (
              <p className="text-sm whitespace-pre-line text-muted-foreground">{brand.notes}</p>
            )}
          </section>
        )}
        {guide && (
          <LabelGuide
            guide={guide}
            pieces={pieces}
            brand={brand}
            onOpen={(line) => showLine(line.name)}
          />
        )}
        {pieces.length === 0 ? (
          <p className="text-sm text-muted-foreground">No {brand.name} pieces yet.</p>
        ) : (
          <>
            <ItemGrid title="Owned" items={owned} data={data} density={density} />
            <ItemGrid title="Wishlist" items={wishlist} data={data} density={density} />
          </>
        )}
      </div>
      <BrandDialog open={editing} brand={brand} onOpenChange={setEditing} />
      {guide && (
        <LineSheet
          guide={guide}
          lineName={search.line}
          brand={brand}
          pieces={pieces}
          onClose={() => showLine(undefined)}
        />
      )}
    </Page>
  )
}
