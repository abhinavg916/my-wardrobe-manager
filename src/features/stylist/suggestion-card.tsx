import { Link } from '@tanstack/react-router'
import { Check, Shirt } from 'lucide-react'
import { useState } from 'react'
import type { Suggestion } from '#shared/stylist.ts'
import { Button, buttonClasses } from '@/components/ui/button'
import { toast } from '@/components/ui/toast'
import { useSaveOutfit } from '@/lib/api/queries'
import { cx } from '@/lib/cx'
import { formatWeekday } from '@/lib/format'
import { readOnly } from '@/lib/read-only'
import type { ClosetData } from '../items/use-closet-data'
import { OutfitCollage } from '../outfits/outfit-card'
import { outfitItems } from '../outfits/outfit-utils'
import { useWearToday } from '../wear-log/use-wear-today'

type SuggestionCardProps = {
  suggestion: Suggestion
  index: number
  data: ClosetData
  occasionId?: string
  occasionName?: string
  today: string
}

export function SuggestionCard({
  suggestion,
  index,
  data,
  occasionId,
  occasionName,
  today,
}: SuggestionCardProps) {
  const saveOutfit = useSaveOutfit()
  const wearToday = useWearToday()
  const [newOutfitId, setNewOutfitId] = useState<string>()
  const savedId = suggestion.outfitId ?? newOutfitId
  const items = outfitItems({ itemIds: suggestion.itemIds }, data)
  const onWishlist = items.some((item) => item.status === 'wishlist')
  const name = `${occasionName ?? formatWeekday(today)} look`

  const save = () =>
    saveOutfit.mutate(
      {
        input: {
          name,
          itemIds: suggestion.itemIds,
          occasionIds: occasionId ? [occasionId] : [],
          tags: ['stylist'],
        },
      },
      {
        onSuccess: (outfit) => {
          setNewOutfitId(outfit.id)
          toast.success(`Saved “${name}” to your outfits`)
        },
      },
    )

  return (
    <article className="flex flex-col gap-4">
      <div className="relative">
        <OutfitCollage items={items} className="aspect-[4/5]" />
        <span className="label-caps absolute top-0 left-0 bg-canvas px-2.5 py-1.5">
          Look {index + 1}
        </span>
      </div>
      <ul className="flex flex-col divide-y divide-line border-y border-line">
        {items.map((item) => (
          <li key={item.id} className="flex items-baseline justify-between gap-3 py-2">
            <Link
              to="/items/$itemId"
              params={{ itemId: item.id }}
              className="truncate text-[11px] leading-4 tracking-[0.06em] uppercase hover:underline"
            >
              {item.name}
            </Link>
            {item.status === 'wishlist' && (
              <span className="shrink-0 text-[10px] tracking-[0.12em] text-fg-muted uppercase">
                Wishlist
              </span>
            )}
          </li>
        ))}
      </ul>
      <ul className="flex flex-col gap-1.5">
        {suggestion.reasons.map((reason) => (
          <li key={reason} className="flex gap-2 text-xs leading-5 text-fg-muted">
            <span aria-hidden className="mt-2.5 h-px w-2 shrink-0 bg-fg-muted" />
            {reason}
          </li>
        ))}
      </ul>
      {!readOnly && (
        <div className="mt-auto flex gap-2 pt-1">
          <Button
            variant="primary"
            icon={Shirt}
            className="flex-1"
            disabled={onWishlist}
            onClick={() =>
              wearToday(
                name,
                items.map((item) => item.id),
                savedId,
              )
            }
          >
            Wear today
          </Button>
          {savedId ? (
            <Link
              to="/outfits/$outfitId"
              params={{ outfitId: savedId }}
              className={cx(buttonClasses('secondary'), 'flex-1')}
            >
              <Check size={15} />
              {suggestion.outfitId ? 'In your outfits' : 'Saved'}
            </Link>
          ) : (
            <Button className="flex-1" disabled={saveOutfit.isPending} onClick={save}>
              Save as outfit
            </Button>
          )}
        </div>
      )}
    </article>
  )
}
