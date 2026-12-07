import { Link } from '@tanstack/react-router'
import type { Brand } from '#shared/model/schema.ts'
import type { BrandTotal } from '#shared/stats/wear-stats.ts'
import { brandCore } from '#shared/brands/tiers.ts'
import {
  Badge,
  Card,
  CardAction,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/display'
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { cn } from '@/lib/utils'
import { formatPrice } from '@/lib/format'
import { readOnly } from '@/lib/read-only'
import { ItemVisual } from '@/common/item-visual'
import type { ClosetData } from '@/common/closet-data'
import { specialtiesOf } from './brand-labels'
import { BrandLogo } from './brand-logo'
import { BrandMenu } from './brand-menu'
import { CoreTag, coreEdge } from './core-tag'
import type { TierProps } from './tier-list'
import {
  PriceBandTag,
  TierBadge,
  WebsiteLink,
  headCell,
  piecesLine,
  revealOnHover,
  tableClass,
} from './tier-list'

const MAX_THUMBS = 6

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
    <Card className={cn('group relative', core && 'border-l-4', coreEdge(core))}>
      <CardHeader>
        <div className="flex items-start gap-4">
          <BrandLogo brand={brand} className="size-14 text-xs" />
          <div className="flex min-w-0 flex-col gap-1.5">
            <CardTitle className="truncate">{brand.name}</CardTitle>
            <CoreTag core={core} />
            <div className="flex min-w-0 items-center gap-2">
              <TierBadge rank={brand.rank} compact />
              <PriceBandTag brand={brand} />
              {brand.website && (
                <WebsiteLink url={brand.website} className="relative z-10 min-w-0 text-xs" />
              )}
            </div>
          </div>
        </div>
        {!readOnly && (
          <CardAction className="relative z-10">
            <BrandMenu brand={brand} used={used} onEdit={onEdit} size="md" />
          </CardAction>
        )}
      </CardHeader>

      {(brand.knownFor.length > 0 || brand.notes || pieces.length > 0) && (
        <CardContent className="flex flex-col gap-4">
          {brand.knownFor.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {brand.knownFor.map((strength, index) => (
                <Badge key={`${strength.segment}-${index}`} tone="outline">
                  {strength.segment}
                  {strength.specialty && (
                    <span className="text-muted-foreground"> · {strength.specialty}</span>
                  )}
                </Badge>
              ))}
            </div>
          )}

          {brand.notes && (
            <p className="line-clamp-3 whitespace-pre-line text-muted-foreground">{brand.notes}</p>
          )}

          {pieces.length > 0 && (
            <div className="grid grid-cols-6 gap-1.5">
              {pieces.slice(0, MAX_THUMBS).map((item) => (
                <ItemVisual key={item.id} item={item} className="aspect-[2/3] rounded-md" />
              ))}
            </div>
          )}
        </CardContent>
      )}

      <CardFooter className="mt-auto gap-4">
        {owned > 0 && <span>{owned} owned</span>}
        {wishlist > 0 && <span>{wishlist} on the wishlist</span>}
        {total && total.spent > 0 && (
          <span className="ml-auto text-muted-foreground tabular-nums">
            {formatPrice(total.spent)} spent
          </span>
        )}
      </CardFooter>
      <Link
        to="/brands/$brandId"
        params={{ brandId: brand.id }}
        aria-label={`All ${brand.name} pieces`}
        className="absolute inset-0 rounded-xl"
      />
    </Card>
  )
}

export function MyBrandsGrid({ brands, totals, data, onEdit }: TierProps & { data: ClosetData }) {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(20rem,1fr))] gap-4">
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
