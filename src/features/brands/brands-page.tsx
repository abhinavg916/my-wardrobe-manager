import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import { PlusIcon } from 'lucide-animated'
import { Bookmark, Ellipsis, ExternalLink, Pencil, Search, SearchX, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import * as z from 'zod'
import type { Brand } from '#shared/model/schema.ts'
import type { BrandTotal } from '#shared/stats/wear-stats.ts'
import { totalsByBrand } from '#shared/stats/wear-stats.ts'
import { EmptyState, Page } from '@/components/layout/page'
import { Button, IconButton } from '@/components/ui/button'
import { ChipGroup } from '@/components/ui/choice'
import { Input } from '@/components/ui/field'
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '@/components/ui/menu'
import { queryKeys } from '@/lib/api/queries'
import { formatPrice, plural } from '@/lib/format'
import { useUndoableDelete } from '@/lib/undoable-delete'
import { readOnly } from '@/lib/read-only'
import { ItemVisual } from '../items/item-visual'
import type { ClosetData } from '../items/use-closet-data'
import { useClosetData } from '../items/use-closet-data'
import { BrandDialog } from './brand-dialog'

export const brandsSearchSchema = z.object({
  q: z.string().optional().catch(undefined),
  segment: z.array(z.string()).optional().catch(undefined),
})
type BrandsSearch = z.infer<typeof brandsSearchSchema>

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
    <article className="flex flex-col gap-4 border border-line p-6 transition-colors hover:border-line-strong">
      <header className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-[15px] font-medium tracking-[0.18em] uppercase">
            {brand.name}
          </h2>
          {brand.website && (
            <a
              href={brand.website}
              target="_blank"
              rel="noreferrer"
              className="mt-1 inline-flex items-center gap-1 text-xs text-fg-muted hover:text-fg hover:underline"
            >
              {hostOf(brand.website)}
              <ExternalLink size={11} />
            </a>
          )}
        </div>
        {!readOnly && (
          <Menu>
            <MenuTrigger render={<IconButton icon={Ellipsis} label={`${brand.name} actions`} />} />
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
            <Link
              key={item.id}
              to="/items/$itemId"
              params={{ itemId: item.id }}
              title={item.name}
              className="outline-offset-1 hover:outline-1 hover:outline-fg"
            >
              <ItemVisual item={item} showNoPhotoMark={false} className="aspect-[2/3]" />
            </Link>
          ))}
        </div>
      )}

      <footer className="mt-auto flex items-center gap-4 border-t border-line pt-4 text-xs">
        {owned > 0 ? (
          <Link to="/" search={{ brand: [brand.id] }} className="hover:underline">
            {owned} owned
          </Link>
        ) : (
          <span className="text-fg-subtle">None owned</span>
        )}
        {wishlist > 0 && (
          <Link
            to="/"
            search={{ status: 'wishlist', brand: [brand.id] }}
            className="hover:underline"
          >
            {wishlist} on the wishlist
          </Link>
        )}
        {total && total.spent > 0 && (
          <span className="ml-auto text-fg-muted tabular-nums">
            {formatPrice(total.spent)} spent
          </span>
        )}
      </footer>
    </article>
  )
}

function clean(search: BrandsSearch): BrandsSearch {
  return {
    q: search.q || undefined,
    segment: search.segment?.length ? search.segment : undefined,
  }
}

export function BrandsPage() {
  const data = useClosetData()
  const search = useSearch({ from: '/brands' })
  const navigate = useNavigate({ from: '/brands' })
  const [editing, setEditing] = useState<{ brand?: Brand } | null>(null)

  const update = (patch: Partial<BrandsSearch>) =>
    void navigate({ search: (previous) => clean({ ...previous, ...patch }), replace: true })

  const totals = useMemo(
    () => new Map(totalsByBrand(data.items).map((total) => [total.brandId, total])),
    [data.items],
  )

  const segments = useMemo(
    () =>
      [...new Set(data.brands.flatMap((brand) => brand.knownFor.map((s) => s.segment)))]
        .sort((a, b) => a.localeCompare(b))
        .map((segment) => ({ value: segment, label: segment })),
    [data.brands],
  )

  const visible = useMemo(() => {
    const tokens = (search.q ?? '').toLowerCase().split(/\s+/).filter(Boolean)
    const wanted = new Set(search.segment ?? [])
    const pieces = (brand: Brand) => {
      const total = totals.get(brand.id)
      return (total?.owned ?? 0) + (total?.wishlist ?? 0)
    }
    return data.brands
      .filter((brand) => {
        if (wanted.size > 0 && !brand.knownFor.some((s) => wanted.has(s.segment))) return false
        const text = [
          brand.name,
          brand.notes,
          ...brand.knownFor.flatMap((s) => [s.segment, s.specialty]),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
        return tokens.every((token) => text.includes(token))
      })
      .sort((a, b) => pieces(b) - pieces(a) || a.name.localeCompare(b.name))
  }, [data.brands, search, totals])

  const filtering = Boolean(search.q) || Boolean(search.segment?.length)

  return (
    <Page
      bare
      width="full"
      title="Brands"
      subtitle={
        filtering
          ? `${visible.length} of ${plural(data.brands.length, 'brand')}`
          : `${plural(data.brands.length, 'brand')} · your shopping guide`
      }
      actions={
        !readOnly && (
          <Button variant="primary" animatedIcon={PlusIcon} onClick={() => setEditing({})}>
            New brand
          </Button>
        )
      }
    >
      {data.brands.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="No brands yet"
          description="Add the brands you buy from and what each one does best."
        />
      ) : (
        <>
          <div className="mb-5 w-96">
            <Input
              icon={Search}
              value={search.q ?? ''}
              onValueChange={(q) => update({ q })}
              placeholder="Search brands, segments, notes…"
              aria-label="Search brands"
            />
          </div>
          {segments.length > 0 && (
            <ChipGroup
              aria-label="Segment"
              className="mb-8"
              options={segments}
              value={search.segment ?? []}
              onValueChange={(segment) => update({ segment })}
            />
          )}
          {visible.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title="No brands match"
              action={
                <Button onClick={() => update({ q: undefined, segment: undefined })}>
                  Clear filters
                </Button>
              }
            />
          ) : (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(20rem,1fr))] gap-5">
              {visible.map((brand) => (
                <BrandCard
                  key={brand.id}
                  brand={brand}
                  total={totals.get(brand.id)}
                  data={data}
                  onEdit={() => setEditing({ brand })}
                />
              ))}
            </div>
          )}
        </>
      )}
      <BrandDialog
        open={editing !== null}
        brand={editing?.brand}
        onOpenChange={(open) => {
          if (!open) setEditing(null)
        }}
      />
    </Page>
  )
}
