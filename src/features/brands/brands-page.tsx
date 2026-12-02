import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import { PlusIcon } from 'lucide-animated'
import { Ellipsis, ExternalLink, Pencil, Stamp, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { Brand } from '#shared/model/schema.ts'
import { PRICE_BANDS } from '#shared/model/schema.ts'
import type { BrandTotal } from '#shared/stats/wear-stats.ts'
import { totalsByBrand } from '#shared/stats/wear-stats.ts'
import { EmptyState, Page } from '@/components/layout/page'
import { Button, IconButton } from '@/components/ui/button'
import { ChipGroup, SegmentedControl } from '@/components/ui/choice'
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '@/components/ui/menu'
import { queryKeys } from '@/lib/api/queries'
import { formatPrice, plural } from '@/lib/format'
import { useUndoableDelete } from '@/lib/undoable-delete'
import { readOnly } from '@/lib/read-only'
import { ItemVisual } from '@/common/item-visual'
import type { ClosetData } from '@/common/closet-data'
import { useClosetData } from '@/common/closet-data'
import { BrandDialog } from './brand-dialog'
import { priceBandLabels, segmentsIn } from './brand-labels'
import type { BrandsSearch } from './search'
import { PriceBandTag, TierList } from './tier-list'

const MAX_THUMBS = 6

const hostOf = (url: string) => new URL(url).hostname.replace(/^www\d?\./, '')

function BrandCard({
  brand,
  total,
  data,
  onEdit,
}: {
  brand: Brand
  total: BrandTotal | undefined
  data: ClosetData
  onEdit: () => void
}) {
  const undoableDelete = useUndoableDelete()
  const pieces = data.items
    .filter((item) => item.brandId === brand.id && item.status !== 'retired')
    .sort((a, b) => Number(b.imageIds.length > 0) - Number(a.imageIds.length > 0))
  const used = data.items.filter((item) => item.brandId === brand.id).length
  const owned = total?.owned ?? 0
  const wishlist = total?.wishlist ?? 0

  return (
    <article className="group relative flex flex-col gap-4 border border-line p-6 transition-colors hover:border-fg">
      <header className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-[15px] font-medium tracking-[0.18em] uppercase">
            {brand.name}
          </h2>
          <div className="mt-1 flex items-center gap-2">
            {brand.rank && (
              <span className="grid size-4 place-items-center border border-fg text-[10px] leading-none">
                {brand.rank}
              </span>
            )}
            <PriceBandTag brand={brand} />
            {brand.website && (
              <a
                href={brand.website}
                target="_blank"
                rel="noreferrer"
                className="relative z-10 inline-flex items-center gap-1 text-xs text-fg-muted hover:text-fg hover:underline"
              >
                {hostOf(brand.website)}
                <ExternalLink size={11} />
              </a>
            )}
          </div>
        </div>
        {!readOnly && (
          <div className="relative z-10">
            <Menu>
              <MenuTrigger
                render={<IconButton icon={Ellipsis} label={`${brand.name} actions`} />}
              />
              <MenuContent>
                <MenuItem icon={Pencil} onClick={onEdit}>
                  Edit
                </MenuItem>
                <MenuSeparator />
                {used > 0 ? (
                  <MenuItem icon={Trash2} disabled>
                    Used by {plural(used, 'piece')}
                  </MenuItem>
                ) : (
                  <MenuItem
                    icon={Trash2}
                    tone="danger"
                    onClick={() =>
                      undoableDelete({
                        id: brand.id,
                        path: `/brands/${brand.id}`,
                        title: `Deleted “${brand.name}”`,
                        invalidate: [queryKeys.brands],
                      })
                    }
                  >
                    Delete
                  </MenuItem>
                )}
              </MenuContent>
            </Menu>
          </div>
        )}
      </header>

      {brand.knownFor.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {brand.knownFor.map((strength, index) => (
            <li
              key={`${strength.segment}-${index}`}
              className="border border-line px-2 py-1 text-[11px] leading-4"
            >
              <span className="tracking-[0.08em] uppercase">{strength.segment}</span>
              {strength.specialty && <span className="text-fg-muted"> · {strength.specialty}</span>}
            </li>
          ))}
        </ul>
      )}

      {brand.notes && (
        <p className="line-clamp-3 text-sm whitespace-pre-line text-fg-muted">{brand.notes}</p>
      )}

      {pieces.length > 0 && (
        <div className="grid grid-cols-6 gap-1.5">
          {pieces.slice(0, MAX_THUMBS).map((item) => (
            <ItemVisual key={item.id} item={item} className="aspect-[2/3]" />
          ))}
        </div>
      )}

      <footer className="mt-auto flex items-center gap-4 border-t border-line pt-4 text-xs">
        {owned > 0 && <span>{owned} owned</span>}
        {wishlist > 0 && <span>{wishlist} on the wishlist</span>}
        {total && total.spent > 0 && (
          <span className="ml-auto text-fg-muted tabular-nums">
            {formatPrice(total.spent)} spent
          </span>
        )}
      </footer>
      <Link
        to="/brands/$brandId"
        params={{ brandId: brand.id }}
        aria-label={`All ${brand.name} pieces`}
        className="absolute inset-0 outline-offset-4"
      />
    </article>
  )
}

export function BrandsPage() {
  const data = useClosetData()
  const navigate = useNavigate()
  const search = useSearch({ from: '/brands/' })
  const [editing, setEditing] = useState<Brand | 'new' | null>(null)

  const totals = useMemo(
    () => new Map(totalsByBrand(data.items).map((total) => [total.brandId, total])),
    [data.items],
  )
  const usedBy = useMemo(() => {
    const counts = new Map<string, number>()
    for (const item of data.items) {
      if (item.brandId) counts.set(item.brandId, (counts.get(item.brandId) ?? 0) + 1)
    }
    return counts
  }, [data.items])

  const piecesOf = (brand: Brand) => {
    const total = totals.get(brand.id)
    return (total?.owned ?? 0) + (total?.wishlist ?? 0)
  }
  const mine = data.brands
    .filter((brand) => piecesOf(brand) > 0)
    .sort((a, b) => piecesOf(b) - piecesOf(a) || a.name.localeCompare(b.name))

  const update = (patch: Partial<BrandsSearch>) =>
    void navigate({ to: '/brands', search: (prev) => ({ ...prev, ...patch }), replace: true })

  const view = search.view ?? 'tiers'
  const segments = search.segment ?? []
  const bands = search.band ?? []
  const matchesSegment = (brand: Brand) =>
    segments.length === 0 || brand.knownFor.some((entry) => segments.includes(entry.segment))
  const matchesBand = (brand: Brand) =>
    bands.length === 0 || (brand.priceBand !== undefined && bands.includes(brand.priceBand))
  const shown = data.brands.filter((brand) => matchesSegment(brand) && matchesBand(brand))

  const segmentOptions = segmentsIn(data.brands).map((segment) => ({
    value: segment,
    label: segment,
    count: data.brands.filter(
      (brand) => matchesBand(brand) && brand.knownFor.some((entry) => entry.segment === segment),
    ).length,
  }))
  const bandOptions = PRICE_BANDS.filter((band) =>
    data.brands.some((brand) => brand.priceBand === band),
  ).map((band) => ({
    value: band,
    label: priceBandLabels[band],
    count: data.brands.filter((brand) => matchesSegment(brand) && brand.priceBand === band).length,
  }))
  const filtered = segments.length > 0 || bands.length > 0

  return (
    <Page
      bare
      width="full"
      title="Brands"
      toolbar={
        data.brands.length > 0 && (
          <div className="flex flex-col gap-5">
            <div className="flex items-end justify-between gap-6">
              <SegmentedControl
                aria-label="View"
                options={[
                  { value: 'tiers', label: 'Tier list', count: data.brands.length },
                  { value: 'mine', label: 'My brands', count: mine.length },
                ]}
                value={view}
                onValueChange={(next) => update({ view: next === 'mine' ? 'mine' : undefined })}
              />
              {view === 'tiers' && bandOptions.length > 0 && (
                <ChipGroup
                  aria-label="Price band"
                  options={bandOptions}
                  value={bands}
                  onValueChange={(band) => update({ band })}
                />
              )}
            </div>
            {view === 'tiers' && segmentOptions.length > 0 && (
              <ChipGroup
                aria-label="Known for"
                options={segmentOptions}
                value={segments}
                onValueChange={(segment) => update({ segment })}
              />
            )}
          </div>
        )
      }
      actions={
        !readOnly &&
        view === 'tiers' && (
          <Button
            size="sm"
            variant="secondary"
            animatedIcon={PlusIcon}
            onClick={() => setEditing('new')}
          >
            Add brand
          </Button>
        )
      }
    >
      {data.brands.length === 0 ? (
        <EmptyState icon={Stamp} title="No brands yet" />
      ) : view === 'tiers' ? (
        shown.length > 0 ? (
          <TierList
            brands={shown}
            totals={totals}
            usedBy={usedBy}
            onEdit={(brand) => setEditing(brand)}
          />
        ) : (
          <div className="flex flex-col items-start gap-4">
            <p className="text-sm text-fg-muted">No brands match these filters.</p>
            {filtered && (
              <Button size="sm" variant="ghost" onClick={() => update({ segment: [], band: [] })}>
                Clear filters
              </Button>
            )}
          </div>
        )
      ) : mine.length === 0 ? (
        <EmptyState icon={Stamp} title="No pieces from any brand yet" />
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(20rem,1fr))] gap-5">
          {mine.map((brand) => (
            <BrandCard
              key={brand.id}
              brand={brand}
              total={totals.get(brand.id)}
              data={data}
              onEdit={() => setEditing(brand)}
            />
          ))}
        </div>
      )}
      <BrandDialog
        open={editing !== null}
        brand={editing === 'new' ? undefined : (editing ?? undefined)}
        onOpenChange={(open) => {
          if (!open) setEditing(null)
        }}
      />
    </Page>
  )
}
