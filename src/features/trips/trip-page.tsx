import { useSuspenseQuery } from '@tanstack/react-query'
import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import { ArrowLeft, MapPin, WandSparkles } from 'lucide-react'
import type { Item } from '#shared/model/schema.ts'
import { EmptyState, Page } from '@/components/layout/page'
import { Button, buttonClasses, IconButton } from '@/components/ui/button'
import { SegmentedControl } from '@/components/ui/choice'
import { tripsQuery } from '@/lib/api/queries'
import { cx } from '@/lib/cx'
import { formatDateRange, formatShortDate, formatWeekday, plural } from '@/lib/format'
import type { Density } from '@/common/density'
import { densityGrids, densityOptions, densityParam } from '@/common/density'
import type { ClosetData } from '@/common/closet-data'
import { useClosetData } from '@/common/closet-data'
import { OutfitCollage } from '@/common/outfit-collage'
import { outfitItems } from '@/common/outfit-items'
import { copyPrompt } from '@/common/image-prompt'
import { tripPrompt } from './look-prompt'
import type { TripDate } from './trip-utils'
import { lookOutfit, tripDates, tripDays, tripLooks } from './trip-utils'

export function TripPage({ tripId }: { tripId: string }) {
  const data = useClosetData()
  const navigate = useNavigate()
  const search = useSearch({ from: '/trips/$tripId/' })
  const { data: trips } = useSuspenseQuery(tripsQuery)
  const trip = trips.find((entry) => entry.id === tripId)
  const density: Density = search.density ?? 'default'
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

  return (
    <Page
      width="full"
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
      actions={
        <>
          <SegmentedControl
            aria-label="Days per row"
            iconOnly
            options={densityOptions}
            value={density}
            onValueChange={(next) =>
              void navigate({
                to: '/trips/$tripId',
                params: { tripId },
                search: { density: densityParam(next) },
                replace: true,
              })
            }
          />
          <Button
            icon={WandSparkles}
            onClick={() =>
              void copyPrompt(
                tripPrompt(trip, data),
                'Collage prompt copied',
                'Paste it into ChatGPT to picture every look of the trip in one image.',
              )
            }
          >
            Copy collage prompt
          </Button>
        </>
      }
    >
      <div className={cx('grid', densityGrids[density])}>
        {tripDays(trip).map((day) => (
          <DayCard key={day.date} tripId={tripId} day={day} data={data} density={density} />
        ))}
      </div>
    </Page>
  )
}

function dayCover(day: TripDate, data: ClosetData): Item[] {
  const outfits = day.looks.flatMap(({ look }) => {
    const outfit = lookOutfit(look.outfitId, data)
    return outfit ? [outfit] : []
  })
  if (outfits.length === 1 && outfits[0]) return outfitItems(outfits[0], data)
  return outfits.flatMap((outfit) => outfitItems(outfit, data).slice(0, 1))
}

type DayCardProps = { tripId: string; day: TripDate; data: ClosetData; density: Density }

function DayCard({ tripId, day, data, density }: DayCardProps) {
  const dressCodes = [...new Set(day.rows.flatMap((row) => (row.dressCode ? [row.dressCode] : [])))]
  return (
    <Link
      to="/trips/$tripId/$date"
      params={{ tripId, date: day.date }}
      className="group flex flex-col gap-2 outline-offset-4"
    >
      <OutfitCollage
        items={dayCover(day, data)}
        className="aspect-[4/5] outline-1 outline-transparent transition-[outline-color] group-hover:outline-fg"
      />
      <p className="flex items-baseline justify-between gap-2 text-[10px] leading-4 tracking-[0.12em] uppercase">
        <span className="truncate">
          {formatWeekday(day.date)} {formatShortDate(day.date)}
        </span>
        <span className="shrink-0 text-fg-muted">{plural(day.looks.length, 'look')}</span>
      </p>
      {density !== 'compact' && dressCodes.length > 0 && (
        <p className="-mt-1.5 truncate text-[11px] text-fg-muted">{dressCodes.join(' / ')}</p>
      )}
      {density === 'comfortable' && (
        <p className="-mt-1 truncate text-[11px] text-fg">
          {day.looks.map(({ look }) => look.label).join(' · ')}
        </p>
      )}
    </Link>
  )
}
