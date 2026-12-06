import { Link } from '@tanstack/react-router'
import { ExternalLink } from 'lucide-react'
import type { Brand, BrandRank } from '#shared/model/schema.ts'
import { BRAND_RANKS } from '#shared/model/schema.ts'
import { BRAND_RANK_NOTES, UNRANKED_NOTE, brandCore } from '#shared/brands/tiers.ts'
import { Tooltip } from '@/components/ui/tooltip'
import { cx } from '@/lib/cx'
import { CoreTag, coreEdge } from './core-tag'
import type { BrandTotal } from '#shared/stats/wear-stats.ts'
import { plural } from '@/lib/format'
import { readOnly } from '@/lib/read-only'
import { hostOf, priceBandLabels, specialtiesOf } from './brand-labels'
import { BrandLogo } from './brand-logo'
import { BrandMenu } from './brand-menu'

const MAX_SPECIALTIES = 3

export const revealOnHover =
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

export type TierProps = {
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
  const core = brandCore(brand)

  return (
    <article
      className={cx(
        'group relative flex min-h-24 flex-col gap-1.5 border border-line p-4 transition-colors hover:border-y-fg hover:border-r-fg',
        core && 'border-l-[3px]',
        coreEdge(core),
      )}
    >
      <div className="flex items-start gap-3">
        <BrandLogo brand={brand} className="size-10" />
        <div className="flex min-w-0 flex-col gap-1.5">
          <CoreTag core={core} />
          <h3 className="line-clamp-2 text-[13px] leading-5 font-medium tracking-[0.14em] uppercase">
            {brand.name}
          </h3>
        </div>
      </div>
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

const tierNote = (rank: BrandRank | undefined) => (rank ? BRAND_RANK_NOTES[rank] : UNRANKED_NOTE)

function TierPoints({ rank }: { rank: BrandRank | undefined }) {
  return (
    <ul className="flex flex-col gap-1 py-1 font-normal">
      {tierNote(rank).points.map((point) => (
        <li key={point}>{point}</li>
      ))}
    </ul>
  )
}

export function TierBadge({ rank }: { rank: BrandRank | undefined }) {
  return (
    <Tooltip side="bottom" content={<TierPoints rank={rank} />}>
      <span
        tabIndex={0}
        className="relative z-10 inline-flex max-w-full items-center gap-2 outline-offset-4"
      >
        {rank ? (
          <span className="grid size-5 shrink-0 place-items-center border border-fg text-[11px] leading-none">
            {rank}
          </span>
        ) : (
          <span className="shrink-0 text-[10px] leading-4 tracking-[0.1em] text-fg-muted uppercase">
            Not ranked
          </span>
        )}
        <span className="truncate text-xs leading-5 text-fg-muted underline decoration-line-strong decoration-dotted underline-offset-4">
          {tierNote(rank).short}
        </span>
      </span>
    </Tooltip>
  )
}

function TierHeading({
  rank,
  count,
  large,
}: {
  rank: BrandRank | undefined
  count: number
  large: boolean
}) {
  const note = tierNote(rank)
  return (
    <Tooltip side="right" content={<TierPoints rank={rank} />}>
      <div tabIndex={0} className="flex flex-col gap-2 outline-offset-4">
        {rank ? (
          <span className={cx('leading-none font-light', large ? 'text-5xl' : 'text-3xl')}>
            {rank}
          </span>
        ) : (
          <span className="label-caps pt-1">Not ranked</span>
        )}
        <span className="text-xs leading-4 text-fg underline decoration-line-strong decoration-dotted underline-offset-4">
          {note.short}
        </span>
        <span className="text-xs text-fg-muted">{plural(count, 'brand')}</span>
      </div>
    </Tooltip>
  )
}

export function TierList({ brands, totals, usedBy, onEdit }: TierProps) {
  return (
    <div className="flex flex-col gap-12">
      {tierRows(brands).map((row) => (
        <section
          key={row.rank ?? 'unranked'}
          className="grid grid-cols-[8rem_minmax(0,1fr)] gap-8 border-t border-fg pt-6"
        >
          <header>
            <TierHeading rank={row.rank} count={row.brands.length} large />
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

export const headCell =
  'sticky top-0 z-10 bg-canvas pb-3 text-left text-[10px] font-normal tracking-[0.14em] text-fg-muted uppercase after:absolute after:inset-x-0 after:bottom-0 after:h-px after:bg-fg'

export function TierTable({ brands, totals, usedBy, onEdit }: TierProps) {
  return (
    <table className="w-full table-fixed text-sm">
      <thead>
        <tr>
          <th className={`${headCell} w-36`}>Tier</th>
          <th className={`${headCell} w-60`}>Brand</th>
          <th className={`${headCell} w-36`}>Category</th>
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
                    <TierHeading rank={row.rank} count={row.brands.length} large={false} />
                  </div>
                </th>
              )}
              <td className="py-3 pr-6">
                <Link
                  to="/brands/$brandId"
                  params={{ brandId: brand.id }}
                  className="group/name flex items-center gap-3"
                >
                  <BrandLogo brand={brand} className="-my-1 size-7 text-[9px]" />
                  <span className="truncate text-[13px] leading-5 font-medium tracking-[0.14em] uppercase group-hover/name:underline">
                    {brand.name}
                  </span>
                </Link>
              </td>
              <td className="py-3 pr-6">
                <CoreTag core={brandCore(brand)} />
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
