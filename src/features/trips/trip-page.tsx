import type { ReactNode } from 'react'
import { useSuspenseQuery } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { ArrowLeft, Ellipsis, MapPin, Pencil, Trash2, TrendingUp, WandSparkles } from 'lucide-react'
import { useState } from 'react'
import type { Trip, TripDay } from '#shared/model/schema.ts'
import { EmptyState, Page } from '@/components/layout/page'
import { Button, buttonClasses, IconButton } from '@/components/ui/button'
import { toneText } from '@/components/ui/display'
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '@/components/ui/menu'
import { queryKeys, tripsQuery } from '@/lib/api/queries'
import { usePendingDeletes } from '@/lib/pending-deletes'
import { useUndoableDelete } from '@/lib/undoable-delete'
import { cn } from '@/lib/utils'
import { readOnly } from '@/lib/read-only'
import { formatDateRange, formatShortDate, formatWeekday, plural } from '@/lib/format'
import type { ClosetData } from '@/common/closet-data'
import { useClosetData } from '@/common/closet-data'
import { weatherLabels } from '@/common/labels'
import { OutfitCollage } from '@/common/outfit-collage'
import { outfitItems } from '@/common/outfit-items'
import { copyPrompt } from '@/common/image-prompt'
import { formatScore, ScoreBadge } from '@/common/score-badge'
import { scoreTone } from '@/common/tones'
import { tripPrompt } from './look-prompt'
import type { TripDate } from './trip-utils'
import { lookAnchor, lookOutfit, tripDates, tripDays, tripLooks, tripStatus } from './trip-utils'
import type { TripScores } from './use-trip-scores'
import { useTripScores } from './use-trip-scores'
import type { TripUpgrades } from './use-trip-upgrades'
import { useTripUpgrades } from './use-trip-upgrades'
import { TripDialog } from './trip-dialog'

export function TripPage({ tripId }: { tripId: string }) {
  const data = useClosetData()
  const navigate = useNavigate()
  const { data: trips } = useSuspenseQuery(tripsQuery)
  const pending = usePendingDeletes()
  const trip = pending.has(tripId) ? undefined : trips.find((entry) => entry.id === tripId)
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

  return <TripView trip={trip} data={data} back={back} />
}

function TripView({ trip, data, back }: { trip: Trip; data: ClosetData; back: ReactNode }) {
  const navigate = useNavigate()
  const scores = useTripScores(trip, data)
  const upgrades = useTripUpgrades(trip, data)
  const undoableDelete = useUndoableDelete()
  const [editing, setEditing] = useState(false)
  const { start, end, count } = tripDates(trip)
  const status = tripStatus(trip)

  return (
    <Page
      width="full"
      title={trip.name}
      subtitle={[
        trip.destination,
        start && end ? formatDateRange(start, end) : null,
        plural(count, 'day'),
        plural(tripLooks(trip).length, 'look'),
        trip.climate && `${weatherLabels[trip.climate]} weather`,
        status.when !== 'past' && status.label,
      ]
        .filter(Boolean)
        .join(' · ')}
      leading={back}
      actions={
        <>
          <span className="mr-4 flex items-baseline gap-3">
            <span className="text-sm font-medium text-muted-foreground">Trip score</span>
            <ScoreBadge score={scores.trip} label="Trip score" subject={trip.name} size="lg" />
          </span>
          {!readOnly && upgrades.count > 0 && (
            <Button
              icon={TrendingUp}
              onClick={() => void upgrades.apply(tripLooks(trip))}
              title="Swap in the better looks the stylist found in your closet and wishlist"
            >
              Update {plural(upgrades.count, 'look')}
            </Button>
          )}
          <Button
            icon={WandSparkles}
            onClick={() =>
              void copyPrompt(
                tripPrompt(trip, data),
                'Collage prompt copied',
                'Paste it into ChatGPT to picture every look of the trip beside the stylist’s pick.',
              )
            }
          >
            Copy collage prompt
          </Button>
          {!readOnly && (
            <Menu>
              <MenuTrigger render={<IconButton icon={Ellipsis} label={`${trip.name} actions`} />} />
              <MenuContent>
                <MenuItem icon={Pencil} onClick={() => setEditing(true)}>
                  Edit trip
                </MenuItem>
                <MenuSeparator />
                <MenuItem
                  icon={Trash2}
                  tone="danger"
                  onClick={() =>
                    undoableDelete({
                      id: trip.id,
                      path: `/trips/${trip.id}`,
                      title: `Deleted “${trip.name}”`,
                      description: 'Its outfits stay saved.',
                      invalidate: [queryKeys.trips],
                      onRemoved: () => void navigate({ to: '/trips' }),
                    })
                  }
                >
                  Delete trip
                </MenuItem>
              </MenuContent>
            </Menu>
          )}
        </>
      }
    >
      <div className="flex flex-col gap-10">
        {trip.notes && <p className="max-w-4xl text-sm text-muted-foreground">{trip.notes}</p>}
        <ol className="flex flex-col">
          {tripDays(trip).map((day) => (
            <TimelineDay
              key={day.date}
              trip={trip}
              day={day}
              data={data}
              scores={scores}
              upgrades={upgrades}
            />
          ))}
        </ol>
      </div>
      <TripDialog open={editing} trip={trip} onOpenChange={setEditing} />
    </Page>
  )
}

type TimelineProps = {
  trip: Trip
  data: ClosetData
  scores: TripScores
  upgrades: TripUpgrades
}

function TimelineDay({ trip, day, ...props }: TimelineProps & { day: TripDate }) {
  const score = props.scores.day(day.date)
  const name = `${formatWeekday(day.date)} ${formatShortDate(day.date)}`
  return (
    <li className="grid grid-cols-[9rem_minmax(0,1fr)] gap-8 border-t py-8 first:border-t-0 first:pt-0">
      <div className="flex flex-col items-start gap-1.5">
        <Link
          to="/trips/$tripId/$date"
          params={{ tripId: trip.id, date: day.date }}
          className="font-heading text-base font-medium underline-offset-4 hover:underline"
        >
          {name}
        </Link>
        {score && <ScoreBadge score={score} label="Day score" subject={`${trip.name} · ${name}`} />}
      </div>
      <div className="flex flex-col gap-8">
        {day.rows.map((row, index) => (
          <TimelinePart key={`${row.label ?? ''}-${index}`} trip={trip} row={row} {...props} />
        ))}
      </div>
    </li>
  )
}

function TimelinePart({ trip, row, data, scores, upgrades }: TimelineProps & { row: TripDay }) {
  return (
    <div className="grid grid-cols-[minmax(0,32rem)_minmax(0,1fr)] items-start gap-10">
      <div className="flex flex-col gap-1">
        {row.label && (
          <span className="text-xs font-medium text-muted-foreground">{row.label}</span>
        )}
        {row.places && <p className="text-sm leading-6">{row.places}</p>}
        {(row.dressCode || row.vibe) && (
          <p className="text-xs leading-5 text-muted-foreground">
            {row.dressCode && <span className="text-foreground">{row.dressCode}</span>}
            {row.dressCode && row.vibe && ' · '}
            {row.vibe}
          </p>
        )}
      </div>
      <div className="flex flex-wrap gap-3">
        {row.looks.map((look, index) => {
          const outfit = lookOutfit(look.outfitId, data)
          const score = scores.look(look)
          const gain = upgrades.of(look)?.gain ?? 0
          return (
            <Link
              key={`${look.label}-${index}`}
              to="/trips/$tripId/$date"
              params={{ tripId: trip.id, date: row.date }}
              hash={lookAnchor(trip, row, look)}
              className="flex w-32 flex-col gap-1.5 rounded-lg"
            >
              {outfit ? (
                <OutfitCollage items={outfitItems(outfit, data)} className="aspect-[4/5]" />
              ) : (
                <span className="flex aspect-[4/5] items-center justify-center rounded-lg border border-dashed border-muted-foreground/40 text-xs text-muted-foreground">
                  No outfit
                </span>
              )}
              <span className="flex items-baseline justify-between gap-2 text-xs">
                <span className="truncate font-medium">{look.label}</span>
                {score && (
                  <span className={cn('tabular-nums', toneText[scoreTone(score.value)])}>
                    {formatScore(score.value)}
                  </span>
                )}
              </span>
              {gain > 0 && (
                <span className="text-xs text-success tabular-nums">
                  +{formatScore(gain)} better look
                </span>
              )}
            </Link>
          )
        })}
      </div>
    </div>
  )
}
