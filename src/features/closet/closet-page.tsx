import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { PlusIcon } from 'lucide-animated'
import { Heart, Search, SearchX, Send, Shirt } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { CategoryGroup, Item, Season } from '#shared/model/schema.ts'
import { CATEGORY_GROUPS, SEASONS } from '#shared/model/schema.ts'
import type { ItemSort } from '#shared/stats/wear-stats.ts'
import { sortItems } from '#shared/stats/wear-stats.ts'
import { EmptyState, Page } from '@/components/layout/page'
import { Button, buttonClasses } from '@/components/ui/button'
import { ChipGroup, SegmentedControl } from '@/components/ui/choice'
import { Input } from '@/components/ui/field'
import type { Option } from '@/components/ui/option'
import { Select } from '@/components/ui/select'
import { cn } from '@/lib/utils'
import { formatPrice, plural } from '@/lib/format'
import { readOnly } from '@/lib/read-only'
import { requestsQuery } from '@/lib/api/queries'
import { RequestItemDialog } from '@/common/request-item-dialog'
import { useWearToday } from '@/common/use-wear-today'
import { useClosetSearch } from './closet-search'
import { FacetFilter } from './facet-filter'
import { ActiveFilterChips, FiltersPanel } from './filters-panel'
import { useItemActions } from './item-actions'
import { ItemCard } from './item-card'
import { ItemDialog } from './item-form/item-dialog'
import { groupLabels, seasonLabels, statusLabels } from '@/common/labels'
import { SeasonDot } from '@/common/tones'
import { sortOccasions } from '@/common/options'
import type { Density } from '@/common/density'
import { densityGrids, densityOptions, densityParam } from '@/common/density'
import { countFilters, facetCounts, filterItems, inScope } from './search'
import { useClosetData } from '@/common/closet-data'

const sortOptions: Option<ItemSort>[] = [
  { value: 'recent', label: 'Recently added' },
  { value: 'most-worn', label: 'Most worn' },
  { value: 'least-worn', label: 'Least worn' },
  { value: 'last-worn', label: 'Last worn' },
]

const isSeason = (value: string): value is Season => SEASONS.some((season) => season === value)

function isTyping(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
  )
}

export function ClosetPage() {
  const data = useClosetData()
  const actions = useItemActions(data)
  const wearToday = useWearToday()
  const { search, update, clearFilters, resetAll } = useClosetSearch()
  const searchRef = useRef<HTMLInputElement>(null)
  const [dialog, setDialog] = useState<{ open: boolean; item?: Item }>({ open: false })
  const [requesting, setRequesting] = useState(false)

  const isWishlist = search.status === 'wishlist'
  const requests = useQuery({ ...requestsQuery, enabled: isWishlist && !readOnly })
  const toReview = (requests.data ?? []).filter(
    (request) =>
      request.status === 'ready' && request.suggestions.some((suggestion) => !suggestion.verdict),
  ).length
  const researching = (requests.data ?? []).some(
    (request) => request.status === 'queued' || request.status === 'researching',
  )
  const density: Density = search.density ?? 'default'
  const scoped = useMemo(
    () => data.items.filter((item) => inScope(item, search.status)),
    [data.items, search.status],
  )
  const visible = useMemo(
    () =>
      sortItems(
        filterItems(data.items, search, data.lookups),
        data.wearIndex,
        search.sort ?? 'recent',
      ),
    [data.items, data.lookups, data.wearIndex, search],
  )
  const wishlistCount = useMemo(
    () => data.items.filter((item) => item.status === 'wishlist').length,
    [data.items],
  )
  const groupCounts = useMemo(
    () => facetCounts(data.items, { ...search, category: undefined }, data.lookups, 'group'),
    [data.items, data.lookups, search],
  )
  const categoryCounts = useMemo(
    () => facetCounts(data.items, search, data.lookups, 'category'),
    [data.items, data.lookups, search],
  )
  const brandCounts = useMemo(
    () => facetCounts(data.items, search, data.lookups, 'brand'),
    [data.items, data.lookups, search],
  )
  const occasionCounts = useMemo(
    () => facetCounts(data.items, search, data.lookups, 'occasion'),
    [data.items, data.lookups, search],
  )
  const seasonCounts = useMemo(
    () => facetCounts(data.items, search, data.lookups, 'season'),
    [data.items, data.lookups, search],
  )

  const groupOptions: Option<CategoryGroup | 'all'>[] = [
    {
      value: 'all',
      label: 'All',
      count: [...groupCounts.values()].reduce((sum, count) => sum + count, 0),
    },
    ...CATEGORY_GROUPS.map((group) => ({
      value: group,
      label: groupLabels[group],
      count: groupCounts.get(group) ?? 0,
    })),
  ]
  const selectedCategories = search.category ?? []
  const categoryChips = search.group
    ? data.categories
        .filter(
          (category) =>
            category.group === search.group &&
            (categoryCounts.has(category.id) || selectedCategories.includes(category.id)),
        )
        .map((category) => ({
          value: category.id,
          label: category.name,
          count: categoryCounts.get(category.id) ?? 0,
        }))
    : []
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

  const selectedSeasons = search.season ?? []
  const seasonOptions = SEASONS.filter(
    (season) => seasonCounts.has(season) || selectedSeasons.includes(season),
  ).map((season) => ({
    value: season,
    label: seasonLabels[season],
    icon: <SeasonDot season={season} />,
    count: seasonCounts.get(season) ?? 0,
  }))

  const filtering = countFilters(search) > 0 || Boolean(search.q) || Boolean(search.group)

  const openAdd = () => setDialog({ open: true })
  const openEdit = (item: Item) => setDialog({ open: true, item })

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || isTyping(event.target)) return
      if (event.key === '/') {
        event.preventDefault()
        searchRef.current?.focus()
      } else if (event.key === 'n' && !readOnly) {
        event.preventDefault()
        setDialog({ open: true })
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const wishlistTotal = isWishlist
    ? scoped.reduce((sum, item) => sum + (item.price ?? 0) * item.quantity, 0)
    : 0
  const summary = [
    search.status && !isWishlist ? statusLabels[search.status] : null,
    filtering
      ? `${visible.length} of ${plural(scoped.length, 'item')}`
      : plural(scoped.length, 'item'),
    wishlistTotal > 0 ? `${formatPrice(wishlistTotal)} to buy` : null,
  ]
    .filter(Boolean)
    .join(' · ')

  const emptyScope = scoped.length === 0

  return (
    <Page
      bare
      width="full"
      toolbar={
        !emptyScope && (
          <div className="flex flex-col gap-5">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <p className="text-sm text-muted-foreground">{summary}</p>
              <div className="ml-auto flex items-center gap-2">
                <div className="mr-2 w-72">
                  <Input
                    ref={searchRef}
                    icon={Search}
                    value={search.q ?? ''}
                    onValueChange={(q) => update({ q: q || undefined })}
                    placeholder="Search"
                    title="Search name, brand, colour or notes ( / )"
                    aria-label="Search items"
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
                <FacetFilter
                  label="Season"
                  options={seasonOptions}
                  value={selectedSeasons}
                  onValueChange={(season) => update({ season: season.filter(isSeason) })}
                />
                <FiltersPanel
                  data={data}
                  search={search}
                  update={update}
                  clearFilters={clearFilters}
                  resultCount={visible.length}
                />
                <div className="w-44">
                  <Select
                    options={sortOptions}
                    value={search.sort ?? 'recent'}
                    onValueChange={(sort) =>
                      update({ sort: sort === 'recent' ? undefined : (sort ?? undefined) })
                    }
                  />
                </div>
              </div>
            </div>
            <div className="flex items-end justify-between gap-6">
              <SegmentedControl
                aria-label="Category group"
                options={groupOptions}
                value={search.group ?? 'all'}
                onValueChange={(group) =>
                  update({
                    group: group === 'all' ? undefined : group,
                    category:
                      group === 'all'
                        ? search.category
                        : search.category?.filter(
                            (id) => data.lookups.categories.get(id)?.group === group,
                          ),
                  })
                }
              />
              <SegmentedControl
                aria-label="Cards per row"
                iconOnly
                options={densityOptions}
                value={density}
                onValueChange={(next) => update({ density: densityParam(next) })}
              />
            </div>
            {categoryChips.length > 1 && (
              <ChipGroup
                aria-label="Categories"
                options={categoryChips}
                value={selectedCategories}
                onValueChange={(category) => update({ category })}
              />
            )}
            <ActiveFilterChips
              data={data}
              search={search}
              update={update}
              clearFilters={clearFilters}
              hide={categoryChips.length > 1 ? ['category'] : []}
            />
          </div>
        )
      }
      actions={
        !readOnly && (
          <>
            {isWishlist && (requests.data?.length ?? 0) > 0 && (
              <Link to="/requests" className={buttonClasses('ghost', 'sm')}>
                Requests
                {(toReview > 0 || researching) && (
                  <span className="text-muted-foreground tabular-nums">
                    {researching ? '· researching' : `· ${toReview} to review`}
                  </span>
                )}
              </Link>
            )}
            {isWishlist && (
              <Button size="sm" icon={Send} onClick={() => setRequesting(true)}>
                Request item
              </Button>
            )}
            <Button
              size="sm"
              variant="primary"
              animatedIcon={PlusIcon}
              onClick={openAdd}
              title="Add item (N)"
            >
              Add item
            </Button>
          </>
        )
      }
    >
      {emptyScope ? (
        isWishlist ? (
          <EmptyState
            icon={Heart}
            title="Nothing on your wishlist"
            description="Add things you plan to buy. You can plan outfits with them before they arrive."
            action={
              !readOnly && (
                <Button variant="primary" onClick={openAdd}>
                  Add to wishlist
                </Button>
              )
            }
          />
        ) : (
          <EmptyState
            icon={Shirt}
            title={
              search.status
                ? `Nothing ${statusLabels[search.status].toLowerCase()}`
                : 'Your closet is empty'
            }
            description={
              wishlistCount > 0 && !search.status
                ? `You have ${plural(wishlistCount, 'item')} on your wishlist. Mark them as bought when they arrive and they'll show up here.`
                : 'Add the clothes you own, with a photo so you can see them at a glance.'
            }
            action={
              <div className="flex gap-2">
                {wishlistCount > 0 && !search.status && (
                  <Link
                    to="/"
                    search={{ status: 'wishlist' }}
                    className={buttonClasses('secondary')}
                  >
                    Open wishlist
                  </Link>
                )}
                {!readOnly && (
                  <Button variant="primary" onClick={openAdd}>
                    Add item
                  </Button>
                )}
              </div>
            }
          />
        )
      ) : visible.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="No items match"
          description="Try fewer filters or a different search."
          action={<Button onClick={resetAll}>Clear search and filters</Button>}
        />
      ) : (
        <div className={cn('grid', densityGrids[density])}>
          {visible.map((item) => (
            <ItemCard
              key={item.id}
              item={item}
              data={data}
              actions={actions}
              onEdit={openEdit}
              onWear={(worn) => wearToday(worn.name, [worn.id])}
              compact={density === 'compact'}
            />
          ))}
        </div>
      )}

      {isWishlist && (
        <RequestItemDialog open={requesting} onOpenChange={setRequesting} data={data} />
      )}
      <ItemDialog
        open={dialog.open}
        onOpenChange={(open) => setDialog((current) => ({ ...current, open }))}
        item={dialog.item}
        defaultStatus={isWishlist ? 'wishlist' : 'active'}
        data={data}
      />
    </Page>
  )
}
