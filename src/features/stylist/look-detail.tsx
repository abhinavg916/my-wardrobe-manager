import { Link } from '@tanstack/react-router'
import { Check, CircleAlert, Shirt } from 'lucide-react'
import { useState } from 'react'
import type { DayType } from '#shared/stylist/day-types.ts'
import type { StyleParameter } from '#shared/stylist/scoring.ts'
import type { PlannedDay } from '#shared/stylist/week-plan.ts'
import { DAY_TYPE_LABELS } from '#shared/stylist/day-types.ts'
import { Button, buttonClasses } from '@/components/ui/button'
import { toast } from '@/components/ui/toast'
import { useSaveOutfit } from '@/lib/api/queries'
import { cx } from '@/lib/cx'
import { capitalize, formatDate, formatWeekday } from '@/lib/format'
import { readOnly } from '@/lib/read-only'
import { ItemVisual } from '@/common/item-visual'
import type { ClosetData } from '@/common/closet-data'
import { useWearToday } from '@/common/use-wear-today'
import { lookItems, wornOn } from './day-card'

const parameterLabels: Record<StyleParameter, string> = {
  silhouette: 'Silhouette',
  proportion: 'Proportion',
  fit: 'Fit',
  fabric: 'Fabric',
  colour: 'Colour',
  pattern: 'Pattern',
  neckline: 'Neckline',
  footwear: 'Footwear',
  formality: 'Dress level',
  occasion: 'Occasion',
  season: 'Season',
  category: 'Pieces',
  brand: 'Brand',
  aesthetic: 'Aesthetic',
  rotation: 'Rotation',
  history: 'History',
}

const occasionFor: Record<DayType, string> = {
  everyday: 'everyday',
  street: 'casual',
  date: 'date',
  party: 'party',
}

type LookDetailProps = { day: PlannedDay; data: ClosetData; today: string }

export function LookDetail({ day, data, today }: LookDetailProps) {
  const saveOutfit = useSaveOutfit()
  const wearToday = useWearToday()
  const [newOutfitId, setNewOutfitId] = useState<string>()
  const [allReasons, setAllReasons] = useState(false)
  const look = day.look
  const items = lookItems(day, data)
  const label = DAY_TYPE_LABELS[day.type]
  const title = `${formatWeekday(day.date)}, ${formatDate(day.date)}`

  if (!look) {
    return (
      <section className="mt-10 border-t border-fg pt-6">
        <h2 className="label-caps">{title}</h2>
        <p className="mt-3 text-sm text-fg-muted">
          Nothing to wear for a {label.toLowerCase()} in {day.season}: see the gaps below.
        </p>
      </section>
    )
  }

  const savedId = look.outfitId ?? newOutfitId
  const onWishlist = items.some((item) => item.status === 'wishlist')
  const name = `${label} look`
  const occasion = data.occasions.find(
    (entry) => entry.name.toLowerCase() === occasionFor[day.type],
  )
  const save = () =>
    saveOutfit.mutate(
      {
        input: {
          name,
          itemIds: look.itemIds,
          occasionIds: occasion ? [occasion.id] : [],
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
    <section className="mt-16 border-t border-fg pt-8">
      <header className="mb-8 flex items-center justify-between gap-6">
        <div className="flex flex-col gap-1">
          <h2 className="label-caps">{title}</h2>
          <p className="text-xs text-fg-muted">
            {label} · {capitalize(day.season)}
            {wornOn(day, data) ? ' · Worn' : ''}
          </p>
        </div>
        {!readOnly && (
          <div className="flex gap-2">
            {day.date === today && (
              <Button
                variant="primary"
                icon={Shirt}
                disabled={onWishlist}
                title={onWishlist ? 'Some pieces are still on the wishlist' : undefined}
                onClick={() => wearToday(name, look.itemIds, savedId)}
              >
                Wear today
              </Button>
            )}
            {savedId ? (
              <Link
                to="/outfits/$outfitId"
                params={{ outfitId: savedId }}
                className={buttonClasses('secondary')}
              >
                <Check size={15} />
                {look.outfitId ? 'In your outfits' : 'Saved'}
              </Link>
            ) : (
              <Button disabled={saveOutfit.isPending} onClick={save}>
                Save as outfit
              </Button>
            )}
          </div>
        )}
      </header>
      <div className="grid grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-16">
        <div className="grid grid-cols-4 content-start gap-3">
          {items.map((item) => (
            <Link
              key={item.id}
              to="/items/$itemId"
              params={{ itemId: item.id }}
              className="group flex flex-col gap-1.5 outline-offset-4"
            >
              <ItemVisual
                item={item}
                className="aspect-[2/3] outline-1 outline-transparent transition-[outline-color] group-hover:outline-fg"
              />
              <span
                className={cx(
                  'line-clamp-2 text-[11px] leading-4',
                  item.status === 'wishlist' ? 'text-fg-subtle' : 'text-fg',
                )}
              >
                {item.name}
              </span>
              {item.status === 'wishlist' && (
                <span className="text-[10px] tracking-[0.12em] text-fg-muted uppercase">
                  Wishlist
                </span>
              )}
            </Link>
          ))}
        </div>
        <div className="flex flex-col gap-5">
          {look.relaxed.length > 0 && (
            <ul className="flex flex-col gap-1.5 border border-line p-3">
              {look.relaxed.map((note) => (
                <li key={note} className="flex gap-2 text-xs leading-5 text-fg-muted">
                  <CircleAlert size={13} className="mt-1 shrink-0" />
                  {note}
                </li>
              ))}
            </ul>
          )}
          <dl className="grid grid-cols-[7rem_1rem_minmax(0,1fr)] gap-x-2 gap-y-2.5">
            {(allReasons
              ? look.reasons
              : [...look.reasons]
                  .filter((reason) => reason.score > 0.05)
                  .sort((a, b) => b.score - a.score)
                  .slice(0, 4)
            ).map((reason) => (
              <div key={reason.parameter} className="contents">
                <dt className="pt-0.5 text-[10px] tracking-[0.14em] text-fg-muted uppercase">
                  {parameterLabels[reason.parameter]}
                </dt>
                <span
                  aria-hidden
                  className={cx(
                    'text-center text-xs leading-5',
                    reason.score < -0.05 ? 'text-fg-muted' : 'text-fg',
                  )}
                >
                  {reason.score > 0.05 ? '+' : reason.score < -0.05 ? '−' : '·'}
                </span>
                <dd
                  className={cx(
                    'text-xs leading-5',
                    reason.score < -0.05 ? 'text-fg-muted' : 'text-fg',
                  )}
                >
                  {reason.text}
                </dd>
              </div>
            ))}
          </dl>
          <div>
            <Button
              size="sm"
              variant="ghost"
              className="-ml-3"
              onClick={() => setAllReasons((all) => !all)}
            >
              {allReasons ? 'Fewer reasons' : `All ${look.reasons.length} reasons`}
            </Button>
          </div>
        </div>
      </div>
    </section>
  )
}
