import { Link } from '@tanstack/react-router'
import { brandCore } from '#shared/brands/tiers.ts'
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { readOnly } from '@/lib/read-only'
import { specialtiesOf } from './brand-labels'
import { BrandLogo } from './brand-logo'
import { BrandMenu } from './brand-menu'
import { PriceBandTag, WebsiteLink, piecesLine, revealOnHover } from './brand-parts'
import { BrandLogoTile } from './brand-tile'
import { CoreTag } from './core-tag'
import type { TierProps } from './tier-list'
import { TierBadge, headCell, tableClass } from './tier-list'

export function MyBrandsGrid({ brands, totals, usedBy, items, onEdit }: TierProps) {
  return (
    <div className="flex flex-wrap gap-3">
      {brands.map((brand) => (
        <BrandLogoTile
          key={brand.id}
          brand={brand}
          total={totals.get(brand.id)}
          used={usedBy.get(brand.id) ?? 0}
          items={items}
          onEdit={() => onEdit(brand)}
        />
      ))}
    </div>
  )
}

export function MyBrandsTable({ brands, totals, usedBy, onEdit }: TierProps) {
  return (
    <table className={tableClass}>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead className={`${headCell} w-52`}>Brand</TableHead>
          <TableHead className={`${headCell} w-48`}>Tier</TableHead>
          <TableHead className={`${headCell} w-28`}>Category</TableHead>
          <TableHead className={`${headCell} w-24`}>Price</TableHead>
          <TableHead className={headCell}>Known for</TableHead>
          <TableHead className={`${headCell} w-36`}>Pieces</TableHead>
          <TableHead className={`${headCell} w-44`}>Website</TableHead>
          {!readOnly && <TableHead className={`${headCell} w-12`} aria-label="Actions" />}
        </TableRow>
      </TableHeader>
      <TableBody>
        {brands.map((brand) => (
          <TableRow key={brand.id} className="group align-top">
            <TableCell>
              <Link
                to="/brands/$brandId"
                params={{ brandId: brand.id }}
                className="group/name flex items-center gap-3"
              >
                <BrandLogo brand={brand} className="size-7 text-[9px]" />
                <span className="truncate font-medium underline-offset-4 group-hover/name:underline">
                  {brand.name}
                </span>
              </Link>
            </TableCell>
            <TableCell>
              <TierBadge rank={brand.rank} />
            </TableCell>
            <TableCell>
              <CoreTag core={brandCore(brand)} />
            </TableCell>
            <TableCell>
              <PriceBandTag brand={brand} />
            </TableCell>
            <TableCell className="whitespace-normal text-muted-foreground">
              {specialtiesOf(brand).join(' · ')}
            </TableCell>
            <TableCell className="whitespace-normal">{piecesLine(totals.get(brand.id))}</TableCell>
            <TableCell>{brand.website && <WebsiteLink url={brand.website} />}</TableCell>
            {!readOnly && (
              <TableCell className="text-right">
                <div className={revealOnHover}>
                  <BrandMenu
                    brand={brand}
                    used={usedBy.get(brand.id) ?? 0}
                    onEdit={() => onEdit(brand)}
                  />
                </div>
              </TableCell>
            )}
          </TableRow>
        ))}
      </TableBody>
    </table>
  )
}
