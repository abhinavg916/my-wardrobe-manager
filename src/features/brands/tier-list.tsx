import { Link } from '@tanstack/react-router'
import { Ellipsis, Pencil, Trash2 } from 'lucide-react'
import type { Brand, BrandRank } from '#shared/model/schema.ts'
import { BRAND_RANKS } from '#shared/model/schema.ts'
import type { BrandTotal } from '#shared/stats/wear-stats.ts'
import { IconButton } from '@/components/ui/button'
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '@/components/ui/menu'
import { queryKeys, useSaveBrand } from '@/lib/api/queries'
import { plural } from '@/lib/format'
import { readOnly } from '@/lib/read-only'
import { useUndoableDelete } from '@/lib/undoable-delete'
import { priceBandLabels, specialtiesOf } from './brand-labels'

const MAX_SPECIALTIES = 3

export function piecesLine(total: BrandTotal | undefined) {
  return [
    total && total.owned > 0 && `${total.owned} owned`,
    total && total.wishlist > 0 && `${total.wishlist} on the wishlist`,
  ]
    .filter(Boolean)
    .join(' · ')
}

export function PriceBandTag({ brand }: { brand: Brand }) {
  if (!brand.priceBand) return null
  return (
    <span className="shrink-0 border border-line px-1.5 text-[10px] leading-4 tracking-[0.1em] text-fg-muted uppercase">
      {priceBandLabels[brand.priceBand]}
    </span>
  )
}

function BrandTile({
  brand,
  total,
  used,
  onEdit,
}: {
  brand: Brand
  total: BrandTotal | undefined
  used: number
  onEdit: () => void
}) {
  const saveBrand = useSaveBrand()
  const undoableDelete = useUndoableDelete()
  const specialties = specialtiesOf(brand)
  const pieces = piecesLine(total)

  const moveTo = (rank: BrandRank) => {
    const { id, ...input } = brand
    saveBrand.mutate({ id, input: { ...input, rank } })
  }

  return (
    <article className="group relative flex min-h-24 flex-col gap-1.5 border border-line p-4 transition-colors hover:border-fg">
      <h3 className="line-clamp-2 text-[13px] leading-5 font-medium tracking-[0.14em] uppercase">
        {brand.name}
      </h3>
      {specialties.length > 0 && (
        <p className="line-clamp-2 text-xs leading-5 text-fg-muted">
          {specialties.slice(0, MAX_SPECIALTIES).join(' · ')}
        </p>
      )}
      <div className="mt-auto flex min-h-7 items-end gap-2">
        <PriceBandTag brand={brand} />
        <span className="mr-auto text-[11px] leading-4">{pieces}</span>
        {!readOnly && (
          <div className="relative z-10 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100 has-data-popup-open:opacity-100">
            <Menu>
              <MenuTrigger
                render={<IconButton size="sm" icon={Ellipsis} label={`${brand.name} actions`} />}
              />
              <MenuContent>
                <MenuItem icon={Pencil} onClick={onEdit}>
                  Edit
                </MenuItem>
                <MenuSeparator />
                {BRAND_RANKS.filter((rank) => rank !== brand.rank).map((rank) => (
                  <MenuItem key={rank} onClick={() => moveTo(rank)}>
                    Move to {rank}
                  </MenuItem>
                ))}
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
      </div>
      <Link
        to="/brands/$brandId"
        params={{ brandId: brand.id }}
        aria-label={brand.name}
        className="absolute inset-0 outline-offset-4"
      />
    </article>
  )
}

export function TierList({
  brands,
  totals,
  usedBy,
  onEdit,
}: {
  brands: readonly Brand[]
  totals: ReadonlyMap<string | undefined, BrandTotal>
  usedBy: ReadonlyMap<string, number>
  onEdit: (brand: Brand) => void
}) {
  const rows = [...BRAND_RANKS, undefined]
    .map((rank) => ({
      rank,
      brands: brands
        .filter((brand) => brand.rank === rank)
        .sort((a, b) => a.name.localeCompare(b.name)),
    }))
    .filter((row) => row.brands.length > 0)

  return (
    <div className="flex flex-col gap-12">
      {rows.map((row) => (
        <section
          key={row.rank ?? 'unranked'}
          className="grid grid-cols-[6rem_minmax(0,1fr)] gap-8 border-t border-fg pt-6"
        >
          <header className="flex flex-col gap-2">
            {row.rank ? (
              <h2 className="text-5xl leading-none font-light">{row.rank}</h2>
            ) : (
              <h2 className="label-caps pt-1">Not ranked</h2>
            )}
            <span className="text-xs text-fg-muted">{plural(row.brands.length, 'brand')}</span>
          </header>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-4">
            {row.brands.map((brand) => (
              <BrandTile
                key={brand.id}
                brand={brand}
                total={totals.get(brand.id)}
                used={usedBy.get(brand.id) ?? 0}
                onEdit={() => onEdit(brand)}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
