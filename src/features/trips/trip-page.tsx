import { useSuspenseQuery } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { ArrowLeft, MapPin } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Item, TripDay, TripLook } from '#shared/schema.ts'
import { EmptyState, Page } from '@/components/layout/page'
import { buttonClasses, IconButton } from '@/components/ui/button'
import { tripsQuery } from '@/lib/api/queries'
import { formatDateRange, formatPrice, formatShortDate, formatWeekday, plural } from '@/lib/format'
import { ItemVisual } from '../items/item-visual'
import { groupLabels } from '../items/labels'
import type { ClosetData } from '../items/use-closet-data'
import { useClosetData } from '../items/use-closet-data'
import { OutfitCollage } from '../outfits/outfit-card'
import { outfitItems, outfitTitle } from '../outfits/outfit-utils'
import { lookOutfit, piecesByGroup, tripDates, tripLooks, tripPieces } from './trip-utils'

export function TripPage({ tripId }: { tripId: string }) {
  const data = useClosetData()
  const navigate = useNavigate()
  const { data: trips } = useSuspenseQuery(tripsQuery)
  const trip = trips.find((entry) => entry.id === tripId)
  const back = (
    <IconButton
      icon={ArrowLeft}
      label="All trips"
      onClick={() => void navigate({ to: '/trips' })}
    />
  )

  if (!trip) {
    return (
      <Page title="Trip not found" leading={back}>
        <EmptyState
          icon={MapPin}
          title="Trip not found"
          description="It may have been deleted."
          action={
            <Link to="/trips" className={buttonClasses('secondary')}>
              All trips
            </Link>
          }
        />
      </Page>
    )
  }

  const { start, end, count } = tripDates(trip)
  const pieces = tripPieces(trip, data)
  const toBuy = pieces.filter((item) => item.status === 'wishlist')

  return (
    <Page
      title={trip.name}
      subtitle={[
        trip.destination,
        start && end ? formatDateRange(start, end) : null,
        plural(count, 'day'),
        plural(tripLooks(trip).length, 'look'),
      ]
        .filter(Boolean)
        .join(' · ')}
      leading={back}
    >
      {trip.notes && <p className="mb-10 max-w-3xl text-sm text-fg-muted">{trip.notes}</p>}
      <div className="grid grid-cols-[minmax(0,1fr)_16rem] items-start gap-12">
        <div className="flex flex-col gap-14">
          {trip.days.map((day, index) => (
            <TripDaySection key={`${day.date}-${day.label ?? ''}-${index}`} day={day} data={data} />
          ))}
        </div>
        <aside className="sticky top-24 flex flex-col gap-10">
          <ToBuy items={toBuy} />
          <PackingList items={pieces} data={data} />
        </aside>
      </div>
    </Page>
  )
}

function TripDaySection({ day, data }: { day: TripDay; data: ClosetData }) {
  return (
    <section className="grid grid-cols-[7rem_minmax(0,1fr)] gap-8 border-t border-fg pt-5">
      <div className="flex flex-col gap-1">
        <span className="text-[32px] leading-none font-light">{Number(day.date.slice(8))}</span>
        <span className="label-caps mt-2 text-fg-muted">
          {formatWeekday(day.date)} · {formatShortDate(day.date).split(' ')[1]}
        </span>
        {day.label && <span className="label-caps mt-1">{day.label}</span>}
      </div>
      <div className="flex flex-col gap-6">
        <header className="flex flex-col gap-1.5">
          {day.dressCode && (
            <h2 className="text-[13px] font-medium tracking-[0.18em] uppercase">{day.dressCode}</h2>
          )}
          {day.places && <p className="text-sm">{day.places}</p>}
          {day.vibe && <p className="text-xs leading-5 text-fg-muted">{day.vibe}</p>}
        </header>
        <div className="grid grid-cols-3 gap-6">
          {day.looks.map((look, index) => (
            <TripLookCard key={`${look.label}-${index}`} look={look} data={data} />
          ))}
        </div>
      </div>
    </section>
  )
}

function TripLookCard({ look, data }: { look: TripLook; data: ClosetData }) {
  const outfit = lookOutfit(look.outfitId, data)
  const items = outfit ? outfitItems(outfit, data) : []
  return (
    <article className="flex flex-col gap-3">
      <span className="label-caps">{look.label}</span>
      {outfit ? (
        <Link
          to="/outfits/$outfitId"
          params={{ outfitId: outfit.id }}
          aria-label={outfitTitle(outfit)}
          className="group block outline-offset-4"
        >
          <OutfitCollage
            items={items}
            className="aspect-[4/5] outline-1 outline-transparent transition-[outline-color] group-hover:outline-fg"
          />
        </Link>
      ) : (
        <div className="grid aspect-[4/5] place-items-center border border-dashed border-line-strong text-xs text-fg-subtle">
          No outfit picked
        </div>
      )}
      {items.length > 0 && (
        <ul className="flex flex-col divide-y divide-line border-y border-line">
          {items.map((item) => (
            <li key={item.id} className="flex items-baseline justify-between gap-3 py-1.5">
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
      )}
      {look.notes && <p className="text-xs leading-5 text-fg-muted">{look.notes}</p>}
    </article>
  )
}

function SideSection({
  title,
  aside,
  children,
}: {
  title: string
  aside?: string
  children: ReactNode
}) {
  return (
    <section className="flex flex-col gap-3">
      <header className="flex items-baseline justify-between gap-3 border-b border-fg pb-2">
        <h2 className="label-caps">{title}</h2>
        {aside && <span className="text-xs text-fg-muted">{aside}</span>}
      </header>
      {children}
    </section>
  )
}

function ToBuy({ items }: { items: readonly Item[] }) {
  const total = items.reduce((sum, item) => sum + (item.price ?? 0), 0)
  const unpriced = items.filter((item) => item.price === undefined).length
  return (
    <SideSection title="To buy" aside={total > 0 ? formatPrice(total) : undefined}>
      {items.length === 0 ? (
        <p className="text-xs text-fg-subtle">
          Everything for this trip is already in your closet.
        </p>
      ) : (
        <>
          <ul className="flex flex-col gap-2">
            {items.map((item) => (
              <li key={item.id}>
                <Link
                  to="/items/$itemId"
                  params={{ itemId: item.id }}
                  className="flex items-center gap-3 hover:underline"
                >
                  <ItemVisual
                    item={item}
                    showNoPhotoMark={false}
                    className="aspect-[2/3] w-7 shrink-0"
                  />
                  <span className="min-w-0 flex-1 truncate text-xs">{item.name}</span>
                  <span className="shrink-0 text-xs text-fg-muted tabular-nums">
                    {item.price === undefined ? '—' : formatPrice(item.price)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          {unpriced > 0 && (
            <p className="text-[11px] text-fg-subtle">
              {plural(unpriced, 'piece')} without a price {unpriced === 1 ? 'is' : 'are'} not in the
              total.
            </p>
          )}
        </>
      )}
    </SideSection>
  )
}

function PackingList({ items, data }: { items: readonly Item[]; data: ClosetData }) {
  return (
    <SideSection title="Packing list" aside={plural(items.length, 'piece')}>
      <div className="flex flex-col gap-4">
        {piecesByGroup(items, data).map(({ group, items: groupItems }) => (
          <div key={group} className="flex flex-col gap-1">
            <span className="text-[10px] tracking-[0.14em] text-fg-muted uppercase">
              {groupLabels[group]}
            </span>
            <ul className="flex flex-col">
              {groupItems.map((item) => (
                <li key={item.id} className="flex items-baseline justify-between gap-3 py-0.5">
                  <Link
                    to="/items/$itemId"
                    params={{ itemId: item.id }}
                    className="truncate text-xs hover:underline"
                  >
                    {item.name}
                  </Link>
                  {item.status === 'wishlist' && (
                    <span className="shrink-0 text-[10px] tracking-[0.12em] text-fg-muted uppercase">
                      Buy
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </SideSection>
  )
}
