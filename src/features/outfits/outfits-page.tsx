import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import { Layers, Search, SearchX } from 'lucide-react'
import { useMemo } from 'react'
import { EmptyState, Page } from '@/components/layout/page'
import { buttonClasses } from '@/components/ui/button'
import { SegmentedControl } from '@/components/ui/choice'
import { Input } from '@/components/ui/field'
import type { Option } from '@/components/ui/option'
import { Select } from '@/components/ui/select'
import { cx } from '@/lib/cx'
import { plural } from '@/lib/format'
import { readOnly } from '@/lib/read-only'
import { densityGrids, densityOptions, densityParam } from '../items/density'
import { FacetFilter } from '../items/facet-filter'
import { sortOccasions } from '../items/options'
import { useClosetData } from '../items/use-closet-data'
import { OutfitCard } from './outfit-card'
import type { OutfitSort, OutfitsSearch } from './outfit-utils'
import { filterOutfits, outfitFacetCounts } from './outfit-utils'

const sortOptions: Option<OutfitSort>[] = [
  { value: 'recent', label: 'Recently created' },
  { value: 'rating', label: 'Highest rated' },
  { value: 'most-worn', label: 'Most worn' },
  { value: 'least-worn', label: 'Least worn' },
]

function clean(search: OutfitsSearch): OutfitsSearch {
  return {
    q: search.q || undefined,
    brand: search.brand?.length ? search.brand : undefined,
    occasion: search.occasion?.length ? search.occasion : undefined,
    sort: search.sort && search.sort !== 'recent' ? search.sort : undefined,
    density: search.density,
  }
}

export function OutfitsPage() {
  const data = useClosetData()
  const search = useSearch({ from: '/outfits/' })
  const navigate = useNavigate({ from: '/outfits/' })
  const update = (patch: Partial<OutfitsSearch>) =>
    void navigate({ search: (previous) => clean({ ...previous, ...patch }), replace: true })

  const density = search.density ?? 'default'
  const visible = useMemo(() => filterOutfits(data.outfits, search, data), [data, search])
  const brandCounts = useMemo(
    () => outfitFacetCounts(data.outfits, search, data, 'brand'),
    [data, search],
  )
  const occasionCounts = useMemo(
    () => outfitFacetCounts(data.outfits, search, data, 'occasion'),
    [data, search],
  )

  const selectedBrands = search.brand ?? []
  const brandOptions = data.brands
    .filter((brand) => brandCounts.has(brand.id) || selectedBrands.includes(brand.id))
    .map((brand) => ({ value: brand.id, label: brand.name, count: brandCounts.get(brand.id) ?? 0 }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
  const selectedOccasions = search.occasion ?? []
  const occasionOptions = sortOccasions(data.occasions)
    .filter(
      (occasion) => occasionCounts.has(occasion.id) || selectedOccasions.includes(occasion.id),
    )
    .map((occasion) => ({
      value: occasion.id,
      label: occasion.name,
      count: occasionCounts.get(occasion.id) ?? 0,
    }))

  const filtering =
    Boolean(search.q) || Boolean(search.occasion?.length) || Boolean(search.brand?.length)
  const summary = filtering
    ? `${visible.length} of ${plural(data.outfits.length, 'outfit')}`
    : plural(data.outfits.length, 'outfit')

  return (
    <Page
      bare
      width="full"
      actions={
        !readOnly && (
          <Link to="/outfits/new" className={buttonClasses('primary', 'sm')}>
            New outfit
          </Link>
        )
      }
    >
      {data.outfits.length === 0 ? (
        <EmptyState
          icon={Layers}
          title="No outfits yet"
          description="Put pieces from your closet or wishlist together and save the looks you like."
          action={
            !readOnly && (
              <Link to="/outfits/new" className={buttonClasses('primary')}>
                Build an outfit
              </Link>
            )
          }
        />
      ) : (
        <>
          <div className="mb-6">
            <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
              <p className="text-xs text-fg-muted">{summary}</p>
              <SegmentedControl
                aria-label="Cards per row"
                options={densityOptions}
                value={density}
                onValueChange={(next) => update({ density: densityParam(next) })}
              />
              <div className="ml-auto flex items-center gap-2">
                <div className="w-80">
                  <Input
                    icon={Search}
                    value={search.q ?? ''}
                    onValueChange={(q) => update({ q })}
                    placeholder="Search names, tags, pieces…"
                    aria-label="Search outfits"
                  />
                </div>
                <FacetFilter
                  label="Brand"
                  options={brandOptions}
                  value={selectedBrands}
                  onValueChange={(brand) => update({ brand })}
                />
                <FacetFilter
                  label="Occasion"
                  options={occasionOptions}
                  value={selectedOccasions}
                  onValueChange={(occasion) => update({ occasion })}
                />
                <div className="w-48">
                  <Select
                    options={sortOptions}
                    value={search.sort ?? 'recent'}
                    onValueChange={(sort) => update({ sort: sort ?? undefined })}
                  />
                </div>
              </div>
            </div>
          </div>
          {visible.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title="No outfits match"
              action={
                <button
                  type="button"
                  className={buttonClasses('secondary')}
                  onClick={() => update({ q: undefined, occasion: undefined, brand: undefined })}
                >
                  Clear filters
                </button>
              }
            />
          ) : (
            <div className={cx('grid', densityGrids[density])}>
              {visible.map((outfit) => (
                <OutfitCard key={outfit.id} outfit={outfit} data={data} />
              ))}
            </div>
          )}
        </>
      )}
    </Page>
  )
}
