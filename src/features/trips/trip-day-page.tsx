import type { ReactNode } from 'react'
import { useSuspenseQuery } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { ArrowLeft, ChevronLeft, ChevronRight, MapPin, WandSparkles } from 'lucide-react'
import type { Trip, TripDay, TripLook } from '#shared/model/schema.ts'
import type { Score } from '#shared/scores/score.ts'
import { EmptyState, Page } from '@/components/layout/page'
import { Button, buttonClasses, IconButton } from '@/components/ui/button'
import { tripsQuery } from '@/lib/api/queries'
import { cx } from '@/lib/cx'
import { formatShortDate, formatWeekday, plural } from '@/lib/format'
import type { ClosetData } from '@/common/closet-data'
import { useClosetData } from '@/common/closet-data'
import { OutfitCollage } from '@/common/outfit-collage'
import { outfitItems, outfitTitle } from '@/common/outfit-items'
import { copyPrompt } from '@/common/image-prompt'
import { ScoreBadge } from '@/common/score-badge'
import { dayPrompt, lookPrompt } from './look-prompt'
import type { TripDate } from './trip-utils'
import { lookOutfit, tripDays } from './trip-utils'
import { useTripScores } from './use-trip-scores'
import type { TripUpgrades } from './use-trip-upgrades'
import { useTripUpgrades } from './use-trip-upgrades'
import { LookUpgradePanel } from './look-upgrade'

export function TripDayPage({ tripId, date }: { tripId: string; date: string }) {
  const navigate = useNavigate()
  const { data: trips } = useSuspenseQuery(tripsQuery)
  const trip = trips.find((entry) => entry.id === tripId)
  const days = trip ? tripDays(trip) : []
  const index = days.findIndex((day) => day.date === date)
  const day = days[index]
  const back = (
    <IconButton
      icon={ArrowLeft}
      label={trip ? `Back to ${trip.name}` : 'All trips'}
      onClick={() =>
        void (trip
          ? navigate({ to: '/trips/$tripId', params: { tripId } })
          : navigate({ to: '/trips' }))
      }
    />
  )

  if (!trip || !day) {
    return (
      <Page title="Day not found" leading={back}>
        <EmptyState
          icon={MapPin}
          title="Day not found"
          description="This date isn't part of the trip."
          action={
            <Link to="/trips" className={buttonClasses('secondary')}>
              All trips
            </Link>
          }
        />
      </Page>
    )
  }

  return (
    <DayView trip={trip} day={day} previous={days[index - 1]} next={days[index + 1]} back={back} />
  )
}

type DayViewProps = {
  trip: Trip
  day: TripDate
  previous: TripDate | undefined
  next: TripDate | undefined
  back: ReactNode
}

function DayView({ trip, day, previous, next, back }: DayViewProps) {
  const data = useClosetData()
  const navigate = useNavigate()
  const scores = useTripScores(trip, data)
  const upgrades = useTripUpgrades(trip, data)
  const dayScore = scores.day(day.date)
  const tripId = trip.id
  const go = (target: string) =>
    void navigate({ to: '/trips/$tripId/$date', params: { tripId, date: target } })
  const dressCodes = [...new Set(day.rows.flatMap((row) => (row.dressCode ? [row.dressCode] : [])))]
  const places = day.rows.flatMap((row) => (row.places ? [row.places] : []))

  return (
    <Page
      width="full"
      title={`${formatWeekday(day.date)} ${formatShortDate(day.date)}`}
      subtitle={[trip.name, ...dressCodes, plural(day.looks.length, 'look')].join(' · ')}
      leading={back}
      actions={
        <>
          {dayScore && (
            <span className="mr-4 flex items-baseline gap-3">
              <span className="label-caps text-fg-muted">Day score</span>
              <ScoreBadge
                score={dayScore}
                label="Day score"
                subject={`${trip.name} · ${formatWeekday(day.date)} ${formatShortDate(day.date)}`}
                size="lg"
              />
            </span>
          )}
          <IconButton
            icon={ChevronLeft}
            variant="secondary"
            label="Previous day"
            title="Previous day"
            disabled={!previous}
            onClick={() => previous && go(previous.date)}
          />
          <IconButton
            icon={ChevronRight}
            variant="secondary"
            label="Next day"
            title="Next day"
            disabled={!next}
            onClick={() => next && go(next.date)}
          />
          <Button
            icon={WandSparkles}
            onClick={() =>
              void copyPrompt(
                dayPrompt(trip, day, data),
                'Day prompt copied',
                'Paste it into ChatGPT to picture this day’s looks in one image.',
              )
            }
          >
            Copy day prompt
          </Button>
        </>
      }
    >
      {places.length > 0 && (
        <p className="mb-6 max-w-4xl text-xs leading-5 text-fg-muted">{places.join(' · ')}</p>
      )}
      <div className="grid grid-cols-4 gap-x-6 gap-y-10">
        {day.looks.map(({ row, look }, lookIndex) => (
          <DayLook
            key={`${row.label ?? ''}-${look.label}-${lookIndex}`}
            trip={trip}
            row={row}
            look={look}
            data={data}
            score={scores.look(look)}
            upgrades={upgrades}
          />
        ))}
      </div>
    </Page>
  )
}

type DayLookProps = {
  trip: Trip
  row: TripDay
  look: TripLook
  data: ClosetData
  score: Score | undefined
  upgrades: TripUpgrades
}

function DayLook({ trip, row, look, data, score, upgrades }: DayLookProps) {
  const outfit = lookOutfit(look.outfitId, data)
  const items = outfit ? outfitItems(outfit, data) : []
  const upgrade = upgrades.of(look)
  const lookName = [row.label !== look.label ? row.label : undefined, look.label]
    .filter(Boolean)
    .join(' · ')
  return (
    <article className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <span className="label-caps">
          {row.label && row.label !== look.label ? `${row.label} · ` : ''}
          {look.label}
        </span>
        <span className="ml-auto" />
        {score && <ScoreBadge score={score} label="Look score" subject={lookName} />}
        {outfit && (
          <IconButton
            icon={WandSparkles}
            size="sm"
            label={`Copy an image prompt for ${look.label}`}
            title="Copy an image prompt for ChatGPT"
            onClick={() =>
              void copyPrompt(
                lookPrompt({ trip, day: row, look, outfit, data }),
                'Image prompt copied',
                'Paste it into ChatGPT to picture this look.',
              )
            }
          />
        )}
      </div>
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
            <li key={item.id}>
              <Link
                to="/items/$itemId"
                params={{ itemId: item.id }}
                title={item.status === 'wishlist' ? `${item.name} (on the wishlist)` : item.name}
                className={cx(
                  'block truncate py-1.5 text-[11px] leading-4 tracking-[0.06em] uppercase hover:underline',
                  item.status === 'wishlist' ? 'text-fg-subtle' : 'text-fg',
                )}
              >
                {item.name}
              </Link>
            </li>
          ))}
        </ul>
      )}
      {look.notes && <p className="text-xs leading-5 text-fg-muted">{look.notes}</p>}
      {upgrade && (
        <LookUpgradePanel
          upgrade={upgrade}
          current={items}
          subject={lookName}
          data={data}
          onApply={() => upgrades.apply([look])}
        />
      )}
    </article>
  )
}
