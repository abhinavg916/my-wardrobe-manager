import { Link } from '@tanstack/react-router'
import { PlusIcon } from 'lucide-animated'
import { Heart, Search, SearchX, Shirt } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { CategoryGroup, Item } from '#shared/schema.ts'
import { CATEGORY_GROUPS } from '#shared/schema.ts'
import type { ItemSort } from '#shared/stats.ts'
import { isOwned, sortItems } from '#shared/stats.ts'
import { EmptyState, Page } from '@/components/layout/page'
import { Button, buttonClasses } from '@/components/ui/button'
import { SegmentedControl } from '@/components/ui/choice'
import { Input } from '@/components/ui/field'
import type { Option } from '@/components/ui/option'
import { Select } from '@/components/ui/select'
import { formatPrice, plural } from '@/lib/format'
import { readOnly } from '@/lib/read-only'
import { useClosetSearch } from './closet-search'
import { ActiveFilterChips, FiltersPanel } from './filters-panel'
import { useItemActions } from './item-actions'
import { ItemCard } from './item-card'
import { ItemDialog } from './item-form/item-dialog'
import { groupLabels, statusLabels } from './labels'
import { countFilters, filterItems } from './search'
import { useClosetData } from './use-closet-data'

const sortOptions: Option<ItemSort>[] = [
  { value: 'recent', label: 'Recently added' },
  { value: 'most-worn', label: 'Most worn' },
  { value: 'least-worn', label: 'Least worn' },
  { value: 'last-worn', label: 'Last worn' },
]

const groupOptions: Option<CategoryGroup | 'all'>[] = [
  { value: 'all', label: 'All' },
  ...CATEGORY_GROUPS.map((group) => ({ value: group, label: groupLabels[group] })),
]

function isTyping(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
  )
}

export function ClosetPage() {
  const data = useClosetData()
  const actions = useItemActions(data)
  const { search, update, clearFilters, resetAll } = useClosetSearch()
  const searchRef = useRef<HTMLInputElement>(null)
  const [dialog, setDialog] = useState<{ open: boolean; item?: Item }>({ open: false })

  const isWishlist = search.status === 'wishlist'
  const inScope = useMemo(
    () =>
      data.items.filter((item) => (search.status ? item.status === search.status : isOwned(item))),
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

  const title = isWishlist ? 'Wishlist' : search.status ? statusLabels[search.status] : 'Closet'
  const wishlistTotal = inScope.reduce((sum, item) => sum + (item.price ?? 0) * item.quantity, 0)
  const subtitle = [
    filtering
      ? `${visible.length} of ${plural(inScope.length, 'item')}`
      : plural(inScope.length, 'item'),
    isWishlist && wishlistTotal > 0 ? `${formatPrice(wishlistTotal)} to buy` : null,
  ]
    .filter(Boolean)
    .join(' · ')

  const emptyScope = inScope.length === 0

  return (
    <Page
      title={title}
      subtitle={subtitle}
      actions={
        !readOnly && (
          <Button variant="primary" animatedIcon={PlusIcon} onClick={openAdd} title="Add item (N)">
            Add item
          </Button>
        )
      }
    >
      {!emptyScope && (
        <>
          <div className="mb-4 flex items-center gap-3">
            <div className="w-96">
              <Input
                ref={searchRef}
                icon={Search}
                value={search.q ?? ''}
                onValueChange={(q) => update({ q: q || undefined })}
                placeholder="Search name, brand, colour, notes…  ( / )"
                aria-label="Search items"
              />
            </div>
            <div className="ml-auto flex items-center gap-2">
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
          <div className="mb-5">
            <SegmentedControl
              aria-label="Category group"
              options={groupOptions}
              value={search.group ?? 'all'}
              onValueChange={(group) => update({ group: group === 'all' ? undefined : group })}
            />
          </div>
          <ActiveFilterChips
            data={data}
            search={search}
            update={update}
            clearFilters={clearFilters}
          />
        </>
      )}

      {emptyScope ? (
        isWishlist ? (
          <EmptyState
            icon={Heart}
            title="Nothing on your wishlist"
            description="Add things you plan to buy. You can plan outfits with them before they arrive."
            action={
              <Button variant="primary" onClick={openAdd}>
                Add to wishlist
              </Button>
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
        <div className="grid grid-cols-[repeat(auto-fill,minmax(12rem,1fr))] gap-x-4 gap-y-12">
          {visible.map((item) => (
            <ItemCard key={item.id} item={item} data={data} actions={actions} onEdit={openEdit} />
          ))}
        </div>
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
