import { Link } from '@tanstack/react-router'
import { ExternalLink } from 'lucide-react'
import type { Brand } from '#shared/model/schema.ts'
import type { BrandTotal } from '#shared/stats/wear-stats.ts'
import { brandCore } from '#shared/brands/tiers.ts'
import { cx } from '@/lib/cx'
import { formatPrice } from '@/lib/format'
import { readOnly } from '@/lib/read-only'
import { ItemVisual } from '@/common/item-visual'
import type { ClosetData } from '@/common/closet-data'
import { hostOf, specialtiesOf } from './brand-labels'
import { BrandLogo } from './brand-logo'
import { BrandMenu } from './brand-menu'
import { CoreTag, coreEdge } from './core-tag'
import type { TierProps } from './tier-list'
import { PriceBandTag, TierBadge, headCell, piecesLine, revealOnHover } from './tier-list'

const MAX_THUMBS = 6

function WebsiteLink({ url, className }: { url: string; className?: string }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      className={cx(
        'inline-flex max-w-full items-center gap-1 text-xs text-fg-muted hover:text-fg hover:underline',
        className,
      )}
    >
      <span className="truncate">{hostOf(url)}</span>
      <ExternalLink size={11} className="shrink-0" />
    </a>
  )
}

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
  const pieces = data.items
    .filter((item) => item.brandId === brand.id && item.status !== 'retired')
    .sort((a, b) => Number(b.imageIds.length > 0) - Number(a.imageIds.length > 0))
  const used = data.items.filter((item) => item.brandId === brand.id).length
  const owned = total?.owned ?? 0
  const wishlist = total?.wishlist ?? 0
  const core = brandCore(brand)

  return (
    <article
      className={cx(
        'group relative flex flex-col gap-4 border border-line p-6 transition-colors hover:border-y-fg hover:border-r-fg',
        core && 'border-l-[3px]',
        coreEdge(core),
      )}
    >
      <header className="flex items-start gap-4">
        <BrandLogo brand={brand} className="size-14 text-xs" />
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <CoreTag core={core} />
          <h2 className="truncate text-[15px] font-medium tracking-[0.18em] uppercase">
            {brand.name}
          </h2>
          <TierBadge rank={brand.rank} />
          <div className="flex items-center gap-3">
            <PriceBandTag brand={brand} />
            {brand.website && <WebsiteLink url={brand.website} className="relative z-10" />}
          </div>
        </div>
        {!readOnly && (
          <div className="relative z-10">
            <BrandMenu brand={brand} used={used} onEdit={onEdit} size="md" />
          </div>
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
            <ItemVisual key={item.id} item={item} className="aspect-[2/3]" />
          ))}
        </div>
      )}

      <footer className="mt-auto flex items-center gap-4 border-t border-line pt-4 text-xs">
        {owned > 0 && <span>{owned} owned</span>}
        {wishlist > 0 && <span>{wishlist} on the wishlist</span>}
        {total && total.spent > 0 && (
          <span className="ml-auto text-fg-muted tabular-nums">
            {formatPrice(total.spent)} spent
          </span>
        )}
      </footer>
      <Link
        to="/brands/$brandId"
        params={{ brandId: brand.id }}
        aria-label={`All ${brand.name} pieces`}
        className="absolute inset-0 outline-offset-4"
      />
    </article>
  )
}

export function MyBrandsGrid({ brands, totals, data, onEdit }: TierProps & { data: ClosetData }) {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(20rem,1fr))] gap-5">
      {brands.map((brand) => (
        <BrandCard
          key={brand.id}
          brand={brand}
          total={totals.get(brand.id)}
          data={data}
          onEdit={() => onEdit(brand)}
        />
      ))}
    </div>
  )
}

export function MyBrandsTable({ brands, totals, usedBy, onEdit }: TierProps) {
  return (
    <table className="w-full table-fixed text-sm">
      <thead>
        <tr>
          <th className={`${headCell} w-52`}>Brand</th>
          <th className={`${headCell} w-52`}>Tier</th>
          <th className={`${headCell} w-36`}>Category</th>
          <th className={`${headCell} w-28`}>Price</th>
          <th className={headCell}>Known for</th>
          <th className={`${headCell} w-40`}>Pieces</th>
          <th className={`${headCell} w-28 pr-6 text-right`}>Spent</th>
          <th className={`${headCell} w-44`}>Website</th>
          {!readOnly && <th className={`${headCell} w-12`} aria-label="Actions" />}
        </tr>
      </thead>
      <tbody>
        {brands.map((brand) => {
          const total = totals.get(brand.id)
          return (
            <tr
              key={brand.id}
              className="group border-t border-line align-top transition-colors first:border-t-0 hover:bg-surface"
            >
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
                <TierBadge rank={brand.rank} />
              </td>
              <td className="py-3 pr-6 leading-5">
                <CoreTag core={brandCore(brand)} />
              </td>
              <td className="py-3 pr-6">
                <PriceBandTag brand={brand} />
              </td>
              <td className="py-3 pr-6 text-xs leading-5 text-fg-muted">
                {specialtiesOf(brand).join(' · ')}
              </td>
              <td className="py-3 pr-6 text-xs leading-5">{piecesLine(total)}</td>
              <td className="py-3 pr-6 text-right text-xs leading-5 text-fg-muted tabular-nums">
                {total && total.spent > 0 && formatPrice(total.spent)}
              </td>
              <td className="py-3 pr-6 leading-5">
                {brand.website && <WebsiteLink url={brand.website} />}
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
          )
        })}
      </tbody>
    </table>
  )
}
