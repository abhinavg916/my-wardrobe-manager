import { Link } from '@tanstack/react-router'
import { Ellipsis, ExternalLink, Pencil, Stamp, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { Brand } from '#shared/model/schema.ts'
import type { BrandTotal } from '#shared/stats/wear-stats.ts'
import { totalsByBrand } from '#shared/stats/wear-stats.ts'
import { EmptyState, Page } from '@/components/layout/page'
import { IconButton } from '@/components/ui/button'
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '@/components/ui/menu'
import { queryKeys } from '@/lib/api/queries'
import { formatPrice, plural } from '@/lib/format'
import { useUndoableDelete } from '@/lib/undoable-delete'
import { readOnly } from '@/lib/read-only'
import { ItemVisual } from '@/common/item-visual'
import type { ClosetData } from '@/common/closet-data'
import { useClosetData } from '@/common/closet-data'
import { BrandDialog } from './brand-dialog'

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
              <ItemVisual item={item} className="aspect-[2/3]" />
            </Link>
          ))}
        </div>
      )}

      <footer className="mt-auto flex items-center gap-4 border-t border-line pt-4 text-xs">
        {owned > 0 && (
          <Link to="/" search={{ brand: [brand.id] }} className="hover:underline">
            {owned} owned
          </Link>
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

export function BrandsPage() {
  const data = useClosetData()
  const [editing, setEditing] = useState<Brand | null>(null)

  const totals = useMemo(
    () => new Map(totalsByBrand(data.items).map((total) => [total.brandId, total])),
    [data.items],
  )

  const brands = useMemo(() => {
    const pieces = (brand: Brand) => {
      const total = totals.get(brand.id)
      return (total?.owned ?? 0) + (total?.wishlist ?? 0)
    }
    return [...data.brands].sort((a, b) => pieces(b) - pieces(a) || a.name.localeCompare(b.name))
  }, [data.brands, totals])

  return (
    <Page bare width="full" title="Brands">
      {brands.length === 0 ? (
        <EmptyState icon={Stamp} title="No brands yet" />
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(20rem,1fr))] gap-5">
          {brands.map((brand) => (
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
        brand={editing ?? undefined}
        onOpenChange={(open) => {
          if (!open) setEditing(null)
        }}
      />
    </Page>
  )
}
