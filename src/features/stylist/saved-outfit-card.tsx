import { Link } from '@tanstack/react-router'
import type { Outfit } from '#shared/model/schema.ts'
import { Card, CardAction, CardDescription, CardHeader, CardTitle } from '@/components/ui/display'
import { Stars } from '@/components/ui/rating'
import { plural } from '@/lib/format'
import type { ClosetData } from '@/common/closet-data'
import { OutfitCollage } from '@/common/outfit-collage'
import { outfitItems, outfitOccasions, outfitStatusLine, outfitTitle } from '@/common/outfit-items'

export function SavedOutfitCard({ outfit, data }: { outfit: Outfit; data: ClosetData }) {
  const items = outfitItems(outfit, data)
  const occasions = outfitOccasions(outfit, data.lookups)
  const status = outfitStatusLine(outfit, items, data)
  return (
    <Card size="sm" className="relative pt-0">
      <OutfitCollage items={items} className="aspect-[4/5] rounded-none" />
      <CardHeader>
        <CardTitle className="truncate">{outfitTitle(outfit)}</CardTitle>
        <CardDescription className="truncate">
          {[plural(items.length, 'piece'), ...occasions].join(' · ')}
        </CardDescription>
        {status && <CardDescription className="truncate">{status}</CardDescription>}
        <CardAction>
          <Stars value={outfit.rating} size={12} />
        </CardAction>
      </CardHeader>
      <Link
        to="/outfits/$outfitId"
        params={{ outfitId: outfit.id }}
        aria-label={outfitTitle(outfit)}
        className="absolute inset-0 rounded-xl"
      />
    </Card>
  )
}
