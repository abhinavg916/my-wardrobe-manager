import { useNavigate, useSearch } from '@tanstack/react-router'
import { PlusIcon } from '@/components/icons/animated-icons'
import { LayoutGrid, Stamp, Table2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { Brand } from '#shared/model/schema.ts'
import { PRICE_BANDS } from '#shared/model/schema.ts'
import { totalsByBrand } from '#shared/stats/wear-stats.ts'
import { EmptyState, Page } from '@/components/layout/page'
import { Button } from '@/components/ui/button'
import { SegmentedControl } from '@/components/ui/choice'
import type { Option } from '@/components/ui/option'
import { readOnly } from '@/lib/read-only'
import { useClosetData } from '@/common/closet-data'
import { FacetFilter } from '@/common/facet-filter'
import { BrandDialog } from './brand-dialog'
import { priceBandLabels } from './brand-labels'
import {
  brandMatches,
  entryMatches,
  isEmptySelection,
  knownForOptions,
  knownForSelection,
  searchFromValues,
  selectionValues,
} from './known-for'
import type { EntryMatch } from './known-for'
import { MyBrandsGrid, MyBrandsTable } from './my-brands'
import type { BrandsSearch } from './search'
import { TierList, TierTable } from './tier-list'

type Layout = 'grid' | 'table'

const layoutOptions: Option<Layout>[] = [
  { value: 'grid', label: 'Grid', icon: <LayoutGrid size={14} /> },
  { value: 'table', label: 'Table', icon: <Table2 size={14} /> },
]

export function BrandsPage() {
  const data = useClosetData()
  const navigate = useNavigate({ from: '/brands/' })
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

  const owned = (brand: Brand) => totals.get(brand.id)?.owned ?? 0
  const wished = (brand: Brand) => totals.get(brand.id)?.wishlist ?? 0
  const mine = data.brands
    .filter((brand) => owned(brand) + wished(brand) > 0)
    .sort((a, b) => owned(b) - owned(a) || wished(b) - wished(a) || a.name.localeCompare(b.name))

  const update = (patch: Partial<BrandsSearch>) =>
    void navigate({ search: (prev) => ({ ...prev, ...patch }), replace: true })

  const view = search.view ?? 'tiers'
  const layout = search.layout ?? 'grid'
  const selection = knownForSelection(search)
  const bands = search.band ?? []
  const matchesKnownFor = (brand: Brand) => brandMatches(brand, selection)
  const matchesBand = (brand: Brand) =>
    bands.length === 0 || (brand.priceBand !== undefined && bands.includes(brand.priceBand))
  const shown = data.brands.filter((brand) => matchesKnownFor(brand) && matchesBand(brand))
  const match: EntryMatch | undefined = isEmptySelection(selection)
    ? undefined
    : (entry) => entryMatches(entry, selection)

  const knownFor = knownForOptions(data.brands, matchesBand)
  const bandOptions = PRICE_BANDS.filter((band) =>
    data.brands.some((brand) => brand.priceBand === band),
  ).map((band) => ({
    value: band,
    label: priceBandLabels[band],
    count: data.brands.filter((brand) => matchesKnownFor(brand) && brand.priceBand === band).length,
  }))
  const filtered = !isEmptySelection(selection) || bands.length > 0

  return (
    <Page
      bare
      width="full"
      title="Brands"
      toolbar={
        data.brands.length > 0 && (
          <div className="flex items-center justify-between gap-6">
            <SegmentedControl
              aria-label="View"
              options={[
                { value: 'tiers', label: 'Tier list', count: data.brands.length },
                { value: 'mine', label: 'My brands', count: mine.length },
              ]}
              value={view}
              onValueChange={(next) => update({ view: next === 'mine' ? 'mine' : undefined })}
            />
            <div className="flex items-center gap-4">
              {view === 'tiers' && (
                <div className="flex items-center gap-1">
                  {knownFor.length > 0 && (
                    <FacetFilter
                      label="Known for"
                      options={knownFor}
                      value={selectionValues(selection)}
                      onValueChange={(values) => update(searchFromValues(values))}
                    />
                  )}
                  {bandOptions.length > 0 && (
                    <FacetFilter
                      label="Price"
                      options={bandOptions}
                      value={bands}
                      onValueChange={(band) => update({ band })}
                    />
                  )}
                </div>
              )}
              <SegmentedControl
                aria-label="Layout"
                iconOnly
                options={layoutOptions}
                value={layout}
                onValueChange={(next) => update({ layout: next === 'table' ? 'table' : undefined })}
              />
            </div>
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
          layout === 'table' ? (
            <TierTable
              brands={shown}
              totals={totals}
              usedBy={usedBy}
              items={data.items}
              match={match}
              onEdit={(brand) => setEditing(brand)}
            />
          ) : (
            <TierList
              brands={shown}
              totals={totals}
              usedBy={usedBy}
              items={data.items}
              match={match}
              onEdit={(brand) => setEditing(brand)}
            />
          )
        ) : (
          <div className="flex flex-col items-start gap-4">
            <p className="text-sm text-muted-foreground">No brands match these filters.</p>
            {filtered && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => update({ core: undefined, segment: undefined, band: undefined })}
              >
                Clear filters
              </Button>
            )}
          </div>
        )
      ) : mine.length === 0 ? (
        <EmptyState icon={Stamp} title="No pieces from any brand yet" />
      ) : layout === 'table' ? (
        <MyBrandsTable
          brands={mine}
          totals={totals}
          usedBy={usedBy}
          items={data.items}
          onEdit={(brand) => setEditing(brand)}
        />
      ) : (
        <MyBrandsGrid
          brands={mine}
          totals={totals}
          usedBy={usedBy}
          items={data.items}
          onEdit={(brand) => setEditing(brand)}
        />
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
