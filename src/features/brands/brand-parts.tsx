import { ExternalLink } from 'lucide-react'
import type { Brand, BrandRank } from '#shared/model/schema.ts'
import { BRAND_RANK_NOTES, UNRANKED_NOTE } from '#shared/brands/tiers.ts'
import type { BrandTotal } from '#shared/stats/wear-stats.ts'
import { Badge } from '@/components/ui/display'
import { cn } from '@/lib/utils'
import { hostOf, priceBandLabels } from './brand-labels'

export const revealOnHover =
  'opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100 has-data-popup-open:opacity-100'

export const tierNote = (rank: BrandRank | undefined) =>
  rank ? BRAND_RANK_NOTES[rank] : UNRANKED_NOTE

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
    <Badge tone="outline" className="shrink-0">
      {priceBandLabels[brand.priceBand]}
    </Badge>
  )
}

export function WebsiteLink({ url, className }: { url: string; className?: string }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      className={cn(
        'inline-flex max-w-full items-center gap-1 text-muted-foreground underline-offset-4 hover:text-foreground hover:underline',
        className,
      )}
    >
      <span className="truncate">{hostOf(url)}</span>
      <ExternalLink className="size-3.5 shrink-0" />
    </a>
  )
}
