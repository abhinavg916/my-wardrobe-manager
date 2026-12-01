import { Link } from '@tanstack/react-router'
import type { Outfit } from '#shared/model/schema.ts'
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
    <article className="group relative">
      <OutfitCollage
        items={items}
        className="aspect-[4/5] outline-1 outline-transparent transition-[outline-color] group-hover:outline-fg"
      />
      <div className="mt-3 flex flex-col gap-1">
        <div className="flex items-start justify-between gap-3">
          <h3 className="truncate text-[11px] leading-4 tracking-[0.08em] uppercase">
            {outfitTitle(outfit)}
          </h3>
          <Stars value={outfit.rating} size={11} />
        </div>
        <p className="truncate text-[11px] leading-4 text-fg-muted">
          {[plural(items.length, 'piece'), ...occasions].join(' · ')}
        </p>
        {status && <p className="truncate text-[11px] leading-4">{status}</p>}
      </div>
      <Link
        to="/outfits/$outfitId"
        params={{ outfitId: outfit.id }}
        aria-label={outfitTitle(outfit)}
        className="absolute inset-0 outline-offset-4"
      />
    </article>
  )
}
