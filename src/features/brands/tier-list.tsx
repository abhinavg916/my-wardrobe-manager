import { Link } from '@tanstack/react-router'
import { ExternalLink } from 'lucide-react'
import type { Brand } from '#shared/model/schema.ts'
import { BRAND_RANKS } from '#shared/model/schema.ts'
import type { BrandTotal } from '#shared/stats/wear-stats.ts'
import { plural } from '@/lib/format'
import { readOnly } from '@/lib/read-only'
import { hostOf, priceBandLabels, specialtiesOf } from './brand-labels'
import { BrandMenu } from './brand-menu'

const MAX_SPECIALTIES = 3

const revealOnHover =
  'opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100 has-data-popup-open:opacity-100'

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

type TierProps = {
  brands: readonly Brand[]
  totals: ReadonlyMap<string | undefined, BrandTotal>
  usedBy: ReadonlyMap<string, number>
  onEdit: (brand: Brand) => void
}

function tierRows(brands: readonly Brand[]) {
  return [...BRAND_RANKS, undefined]
    .map((rank) => ({
      rank,
      brands: brands
        .filter((brand) => brand.rank === rank)
        .sort((a, b) => a.name.localeCompare(b.name)),
    }))
    .filter((row) => row.brands.length > 0)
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
  const specialties = specialtiesOf(brand)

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
        <span className="mr-auto text-[11px] leading-4">{piecesLine(total)}</span>
        {!readOnly && (
          <div className={`relative z-10 ${revealOnHover}`}>
            <BrandMenu brand={brand} used={used} onEdit={onEdit} />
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

export function TierList({ brands, totals, usedBy, onEdit }: TierProps) {
  return (
    <div className="flex flex-col gap-12">
      {tierRows(brands).map((row) => (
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

const headCell =
  'sticky top-0 z-10 bg-canvas pb-3 text-left text-[10px] font-normal tracking-[0.14em] text-fg-muted uppercase after:absolute after:inset-x-0 after:bottom-0 after:h-px after:bg-fg'

export function TierTable({ brands, totals, usedBy, onEdit }: TierProps) {
  return (
    <table className="w-full table-fixed text-sm">
      <thead>
        <tr>
          <th className={`${headCell} w-28`}>Tier</th>
          <th className={`${headCell} w-60`}>Brand</th>
          <th className={`${headCell} w-28`}>Price</th>
          <th className={headCell}>Known for</th>
          <th className={`${headCell} w-52`}>Pieces</th>
          <th className={`${headCell} w-56`}>Website</th>
          {!readOnly && <th className={`${headCell} w-12`} aria-label="Actions" />}
        </tr>
      </thead>
      {tierRows(brands).map((row) => (
        <tbody key={row.rank ?? 'unranked'} className="border-t border-fg first-of-type:border-t-0">
          {row.brands.map((brand, index) => (
            <tr
              key={brand.id}
              className="group border-t border-line align-top transition-colors first:border-t-0 hover:bg-surface"
            >
              {index === 0 && (
                <th
                  scope="rowgroup"
                  rowSpan={row.brands.length}
                  className="bg-canvas py-3 pr-4 text-left font-normal"
                >
                  <div className="sticky top-10">
                    {row.rank ? (
                      <span className="text-3xl leading-none font-light">{row.rank}</span>
                    ) : (
                      <span className="label-caps">Not ranked</span>
                    )}
                    <span className="mt-2 block text-xs text-fg-muted">
                      {plural(row.brands.length, 'brand')}
                    </span>
                  </div>
                </th>
              )}
              <td className="py-3 pr-6">
                <Link
                  to="/brands/$brandId"
                  params={{ brandId: brand.id }}
                  className="text-[13px] leading-5 font-medium tracking-[0.14em] uppercase hover:underline"
                >
                  {brand.name}
                </Link>
              </td>
              <td className="py-3 pr-6">
                <PriceBandTag brand={brand} />
              </td>
              <td className="py-3 pr-6 text-xs leading-5 text-fg-muted">
                {specialtiesOf(brand).join(' · ')}
              </td>
              <td className="py-3 pr-6 text-xs leading-5">{piecesLine(totals.get(brand.id))}</td>
              <td className="py-3 pr-6 text-xs leading-5">
                {brand.website && (
                  <a
                    href={brand.website}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex max-w-full items-center gap-1 text-fg-muted hover:text-fg hover:underline"
                  >
                    <span className="truncate">{hostOf(brand.website)}</span>
                    <ExternalLink size={11} className="shrink-0" />
                  </a>
                )}
              </td>
              {!readOnly && (
                <td className="py-1.5 text-right">
                  <div className={revealOnHover}>
                    <BrandMenu
                      brand={brand}
                      used={usedBy.get(brand.id) ?? 0}
                      onEdit={() => onEdit(brand)}
                    />
                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      ))}
    </table>
  )
}
