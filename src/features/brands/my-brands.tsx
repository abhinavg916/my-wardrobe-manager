import { brandCore } from '#shared/brands/tiers.ts'
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { PriceBandTag } from './brand-parts'
import { Count, KnownForCell, RowActions, actionsWidth } from './brand-row'
import { BrandLogoTile } from './brand-tile'
import { CategoryLink } from './core-tag'
import type { TierProps } from './tier-list'
import { BrandName, TierBadge, headCell, tableClass } from './tier-list'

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
          <TableHead className={`${headCell} w-20`}>Tier</TableHead>
          <TableHead className={`${headCell} w-28`}>Category</TableHead>
          <TableHead className={`${headCell} w-24`}>Price</TableHead>
          <TableHead className={headCell}>Known for</TableHead>
          <TableHead className={`${headCell} w-20 text-right`}>Owned</TableHead>
          <TableHead className={`${headCell} w-20 text-right`}>Wishlist</TableHead>
          <TableHead className={`${headCell} ${actionsWidth}`} aria-label="Actions" />
        </TableRow>
      </TableHeader>
      <TableBody>
        {brands.map((brand) => {
          const total = totals.get(brand.id)
          return (
            <TableRow key={brand.id} className="group align-top">
              <TableCell>
                <BrandName brand={brand} />
              </TableCell>
              <TableCell>
                <TierBadge rank={brand.rank} compact />
              </TableCell>
              <TableCell>
                <CategoryLink core={brandCore(brand)} />
              </TableCell>
              <TableCell>
                <PriceBandTag brand={brand} />
              </TableCell>
              <TableCell className="whitespace-normal">
                <KnownForCell brand={brand} />
              </TableCell>
              <TableCell className="text-right">
                <Count value={total?.owned ?? 0} />
              </TableCell>
              <TableCell className="text-right">
                <Count value={total?.wishlist ?? 0} />
              </TableCell>
              <TableCell className="py-1">
                <RowActions
                  brand={brand}
                  used={usedBy.get(brand.id) ?? 0}
                  onEdit={() => onEdit(brand)}
                />
              </TableCell>
            </TableRow>
          )
        })}
      </TableBody>
    </table>
  )
}
