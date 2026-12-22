import { sum, sumBy } from 'es-toolkit'
import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { PlusIcon } from '@/components/icons/animated-icons'
import {
  Clock,
  Heart,
  ImageOff,
  List,
  Receipt,
  Search,
  SearchX,
  Send,
  Shirt,
  SquareCheck,
  Stamp,
  WashingMachine,
} from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import type { CategoryGroup, Item, Season } from '#shared/model/schema.ts'
import { CATEGORY_GROUPS, SEASONS } from '#shared/model/schema.ts'
import { toLocalIsoDate } from '#shared/calendar/dates.ts'
import { EmptyState, Page } from '@/components/layout/page'
import { Button, buttonClasses, IconButton } from '@/components/ui/button'
import { Chip, ChipGroup, SegmentedControl } from '@/components/ui/choice'
import { Input } from '@/components/ui/field'
import type { Option } from '@/components/ui/option'
import { Select } from '@/components/ui/select'
import { cn } from '@/lib/utils'
import { formatPrice, plural } from '@/lib/format'
import { readOnly } from '@/lib/read-only'
import { useShortcut } from '@/lib/shortcuts'
import { billsQuery, requestsQuery } from '@/lib/api/queries'
import { BillUploadDialog } from '@/common/bill-upload-dialog'
import { RequestItemDialog } from '@/common/request-item-dialog'
import { useWearToday } from '@/common/use-wear-today'
import { useClosetSearch } from './closet-search'
import { FacetFilter } from '@/common/facet-filter'
import { ActiveFilterChips, FiltersPanel } from './filters-panel'
import { useItemActions } from './item-actions'
import { ItemCard } from './item-card'
import { ItemList } from './item-list'
import { ItemDialog } from './item-form/item-dialog'
import { groupLabels, seasonLabels, statusLabels } from '@/common/labels'
import { SeasonDot } from '@/common/tones'
import { sortOccasions } from '@/common/options'
import type { Density } from '@/common/density'
import { densityGrids, densityOptions, densityParam } from '@/common/density'
import type { ClosetSort } from './search'
import { countFilters, facetCounts, filterItems, inScope, shelve, sortCloset } from './filtering'
import { ShelfTitle } from './shelf-title'
import { SelectionBar } from './selection-bar'
import { useClosetData } from '@/common/closet-data'

const closetSortOptions: Option<ClosetSort>[] = [
  { value: 'recent', label: 'Recently added' },
  { value: 'photos', label: 'Photos first' },
  { value: 'most-worn', label: 'Most worn' },
  { value: 'least-worn', label: 'Least worn' },
  { value: 'last-worn', label: 'Last worn' },
]

const wishlistSortOptions: Option<ClosetSort>[] = [
  { value: 'recent', label: 'Recently added' },
  { value: 'photos', label: 'Photos first' },
  { value: 'unlocks', label: 'Unlocks most outfits' },
]

type ClosetLayout = Density | 'list'

const layoutOptions: Option<ClosetLayout>[] = [
  ...densityOptions,
  { value: 'list', label: 'List', icon: <List size={14} /> },
]

const isSeason = (value: string): value is Season => SEASONS.some((season) => season === value)

export function ClosetPage() {
  const data = useClosetData()
  const actions = useItemActions(data)
  const wearToday = useWearToday()
  const { search, update, clearFilters, resetAll } = useClosetSearch()
  const searchRef = useRef<HTMLInputElement>(null)
  const [dialog, setDialog] = useState<{ open: boolean; item?: Item }>({ open: false })
  const [requesting, setRequesting] = useState(false)
  const [billing, setBilling] = useState(false)
  const [selecting, setSelecting] = useState(false)
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(new Set())
  const [anchorId, setAnchorId] = useState<string>()

  const isWishlist = search.status === 'wishlist'
  const requests = useQuery({ ...requestsQuery, enabled: isWishlist && !readOnly })
  const toReview = (requests.data ?? []).filter(
    (request) =>
      request.status === 'ready' && request.suggestions.some((suggestion) => !suggestion.verdict),
  ).length
  const researching = (requests.data ?? []).some(
    (request) => request.status === 'queued' || request.status === 'researching',
  )
  const bills = useQuery({ ...billsQuery, enabled: !isWishlist && !readOnly })
  const billsToReview = (bills.data ?? []).filter(
    (bill) => bill.status === 'ready' && bill.lines.some((line) => !line.verdict),
  ).length
  const readingBill = (bills.data ?? []).some(
    (bill) => bill.status === 'queued' || bill.status === 'researching',
  )
  const density: Density = search.density ?? 'default'
  const scoped = useMemo(
    () => data.items.filter((item) => inScope(item, search.status)),
    [data.items, search.status],
  )
  const today = toLocalIsoDate()
  const wear = useMemo(() => ({ wearIndex: data.wearIndex, today }), [data.wearIndex, today])
  const sortOptions = isWishlist ? wishlistSortOptions : closetSortOptions
  const sort =
    search.sort && sortOptions.some((option) => option.value === search.sort)
      ? search.sort
      : 'recent'
  const shelves = useMemo(
    () =>
      shelve(
        sortCloset(filterItems(data.items, search, data.lookups, wear), sort, {
          wearIndex: data.wearIndex,
          outfits: data.outfits,
          allItems: data.items,
        }),
        data.categories,
      ),
    [data.items, data.lookups, data.categories, data.wearIndex, data.outfits, search, wear, sort],
  )
  const visible = useMemo(() => shelves.flatMap((shelf) => shelf.items), [shelves])
  const quickCounts = useMemo(
    () => ({
      laundry: filterItems(data.items, { ...search, status: 'laundry' }, data.lookups, wear).length,
      idle: filterItems(data.items, { ...search, idle: true }, data.lookups, wear).length,
      noPhoto: filterItems(
        data.items,
        { ...search, withPhoto: undefined, noPhoto: true },
        data.lookups,
        wear,
      ).length,
      noBrand: filterItems(data.items, { ...search, noBrand: true }, data.lookups, wear).length,
    }),
    [data.items, data.lookups, search, wear],
  )
  const selected = visible.filter((item) => selectedIds.has(item.id))
  const stopSelecting = () => {
    setSelecting(false)
    setSelectedIds(new Set())
    setAnchorId(undefined)
  }
  const toggleSelecting = () => (selecting ? stopSelecting() : setSelecting(true))
  const toggleSelect = (item: Item, range: boolean) => {
    const anchor = anchorId ? visible.findIndex((entry) => entry.id === anchorId) : -1
    const index = visible.findIndex((entry) => entry.id === item.id)
    setSelectedIds((current) => {
      const next = new Set(current)
      if (range && anchor >= 0) {
        const [from, to] = anchor < index ? [anchor, index] : [index, anchor]
        for (const entry of visible.slice(from, to + 1)) next.add(entry.id)
      } else if (next.has(item.id)) next.delete(item.id)
      else next.add(item.id)
      return next
    })
    setAnchorId(item.id)
  }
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
      count: sum([...groupCounts.values()]),
    },
    ...CATEGORY_GROUPS.flatMap((group) => {
      const count = groupCounts.get(group) ?? 0
      return count > 0 || search.group === group
        ? [{ value: group, label: groupLabels[group], count }]
        : []
    }),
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

  const showShelfTitles = !(shelves.length === 1 && selectedCategories.length === 1)

  const filtering = countFilters(search) > 0 || Boolean(search.q) || Boolean(search.group)

  const dialogOpen = dialog.open || (search.open === 'add' && !readOnly)
  const requestOpen = requesting || (search.open === 'request' && isWishlist && !readOnly)
  const billOpen = billing || (search.open === 'bill' && !isWishlist && !readOnly)
  const closeFromUrl = () => {
    if (search.open) update({ open: undefined })
  }

  const openAdd = () => setDialog({ open: true })
  const openEdit = (item: Item) => setDialog({ open: true, item })

  useShortcut('escape', stopSelecting)
  useShortcut('s', toggleSelecting, { enabled: !readOnly, preventDefault: true })
  useShortcut('/', () => searchRef.current?.focus(), { preventDefault: true })
  useShortcut('n', openAdd, { enabled: !readOnly, preventDefault: true })

  const wishlistTotal = isWishlist ? sumBy(scoped, (item) => (item.price ?? 0) * item.quantity) : 0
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
                    value={sort}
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
              <div className="ml-auto flex items-center gap-2">
                {!isWishlist && (quickCounts.laundry > 0 || search.status === 'laundry') && (
                  <Chip
                    pressed={search.status === 'laundry'}
                    icon={<WashingMachine />}
                    onClick={() =>
                      update({ status: search.status === 'laundry' ? undefined : 'laundry' })
                    }
                  >
                    In the wash
                    <span className="tabular-nums opacity-60">{quickCounts.laundry}</span>
                  </Chip>
                )}
                {!isWishlist && (quickCounts.idle > 0 || search.idle) && (
                  <Chip
                    pressed={Boolean(search.idle)}
                    icon={<Clock />}
                    onClick={() => update({ idle: !search.idle || undefined })}
                  >
                    Not worn in 90 days
                    <span className="tabular-nums opacity-60">{quickCounts.idle}</span>
                  </Chip>
                )}
                {(quickCounts.noPhoto > 0 || search.noPhoto) && (
                  <Chip
                    pressed={Boolean(search.noPhoto)}
                    icon={<ImageOff />}
                    onClick={() =>
                      update({ noPhoto: !search.noPhoto || undefined, withPhoto: undefined })
                    }
                  >
                    Needs photo
                    <span className="tabular-nums opacity-60">{quickCounts.noPhoto}</span>
                  </Chip>
                )}
                {(quickCounts.noBrand > 0 || search.noBrand) && (
                  <Chip
                    pressed={Boolean(search.noBrand)}
                    icon={<Stamp />}
                    onClick={() => update({ noBrand: !search.noBrand || undefined })}
                  >
                    No brand
                    <span className="tabular-nums opacity-60">{quickCounts.noBrand}</span>
                  </Chip>
                )}
              </div>
              <SegmentedControl
                aria-label="Layout"
                iconOnly
                options={layoutOptions}
                value={search.layout ?? density}
                onValueChange={(next) =>
                  next === 'list'
                    ? update({ layout: 'list' })
                    : update({ layout: undefined, density: densityParam(next) })
                }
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
            {!isWishlist && (billsToReview > 0 || readingBill) && (
              <Link to="/bills" className={buttonClasses('ghost', 'sm')}>
                Bills
                <span className="text-muted-foreground tabular-nums">
                  {readingBill ? '· reading' : `· ${billsToReview} to review`}
                </span>
              </Link>
            )}
            {!emptyScope && (
              <Button
                size="sm"
                variant={selecting ? 'soft' : 'secondary'}
                icon={SquareCheck}
                title="Select several pieces (S)"
                onClick={toggleSelecting}
              >
                {selecting ? 'Done' : 'Select'}
              </Button>
            )}
            {!isWishlist && (
              <IconButton
                size="sm"
                variant="secondary"
                icon={Receipt}
                label="Add from a bill"
                title="Add from a bill"
                onClick={() => setBilling(true)}
              />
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
                    to="/closet"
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
      ) : search.layout === 'list' ? (
        <div className={cn(selecting && 'pb-24')}>
          <ItemList
            shelves={shelves}
            showShelfTitles={showShelfTitles}
            data={data}
            actions={actions}
            onEdit={openEdit}
            onWear={(worn) => wearToday(worn.name, [worn.id])}
            wishlist={isWishlist}
            selecting={selecting}
            selectedIds={selectedIds}
            onToggleSelect={toggleSelect}
          />
        </div>
      ) : (
        <div className={cn('flex flex-col gap-12', selecting && 'pb-24')}>
          {shelves.map((shelf) => (
            <section
              key={shelf.category?.id ?? 'other'}
              className="-m-1 flex flex-col gap-4 p-1 [contain-intrinsic-size:auto_40rem] [content-visibility:auto]"
            >
              {showShelfTitles && (
                <h2>
                  <ShelfTitle shelf={shelf} wishlist={isWishlist} />
                </h2>
              )}
              <div className={cn('grid', densityGrids[density])}>
                {shelf.items.map((item) => (
                  <ItemCard
                    key={item.id}
                    item={item}
                    data={data}
                    actions={actions}
                    onEdit={openEdit}
                    onWear={(worn) => wearToday(worn.name, [worn.id])}
                    compact={density === 'compact'}
                    selecting={selecting}
                    selected={selectedIds.has(item.id)}
                    onToggleSelect={toggleSelect}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {selecting && !readOnly && (
        <SelectionBar
          selected={selected}
          visibleCount={visible.length}
          onSelectAll={() => setSelectedIds(new Set(visible.map((item) => item.id)))}
          onClear={() => setSelectedIds(new Set())}
        />
      )}

      {isWishlist && (
        <RequestItemDialog
          open={requestOpen}
          onOpenChange={(open) => {
            setRequesting(open)
            if (!open) closeFromUrl()
          }}
          data={data}
        />
      )}
      {!isWishlist && (
        <BillUploadDialog
          open={billOpen}
          onOpenChange={(open) => {
            setBilling(open)
            if (!open) closeFromUrl()
          }}
        />
      )}
      <ItemDialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialog((current) => ({ ...current, open }))
          if (!open) closeFromUrl()
        }}
        item={dialog.item}
        defaultStatus={isWishlist ? 'wishlist' : 'active'}
        data={data}
      />
    </Page>
  )
}
