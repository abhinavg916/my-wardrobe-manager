import type { ReactNode } from 'react'
import { useSuspenseQuery } from '@tanstack/react-query'
import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import { ArrowLeft, Ellipsis, MapPin, Pencil, Trash2, TrendingUp, WandSparkles } from 'lucide-react'
import { useState } from 'react'
import type { Item, Trip } from '#shared/model/schema.ts'
import type { Score } from '#shared/scores/score.ts'
import { EmptyState, Page } from '@/components/layout/page'
import { Button, buttonClasses, IconButton } from '@/components/ui/button'
import { SegmentedControl } from '@/components/ui/choice'
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '@/components/ui/menu'
import { queryKeys, tripsQuery } from '@/lib/api/queries'
import { usePendingDeletes } from '@/lib/pending-deletes'
import { useUndoableDelete } from '@/lib/undoable-delete'
import { cn } from '@/lib/utils'
import { readOnly } from '@/lib/read-only'
import { formatDateRange, formatShortDate, formatWeekday, plural } from '@/lib/format'
import type { Density } from '@/common/density'
import { densityGrids, densityOptions, densityParam } from '@/common/density'
import type { ClosetData } from '@/common/closet-data'
import { useClosetData } from '@/common/closet-data'
import { OutfitCollage } from '@/common/outfit-collage'
import { outfitItems } from '@/common/outfit-items'
import { copyPrompt } from '@/common/image-prompt'
import { formatScore, ScoreBadge } from '@/common/score-badge'
import { tripPrompt } from './look-prompt'
import type { TripDate } from './trip-utils'
import { lookOutfit, tripDates, tripDays, tripLooks } from './trip-utils'
import { useTripScores } from './use-trip-scores'
import { Card, CardAction, CardDescription, CardHeader, CardTitle } from '@/components/ui/display'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useTripUpgrades } from './use-trip-upgrades'
import { TripDialog } from './trip-dialog'

export function TripPage({ tripId }: { tripId: string }) {
  const data = useClosetData()
  const navigate = useNavigate()
  const search = useSearch({ from: '/trips/$tripId/' })
  const { data: trips } = useSuspenseQuery(tripsQuery)
  const pending = usePendingDeletes()
  const trip = pending.has(tripId) ? undefined : trips.find((entry) => entry.id === tripId)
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

  return <TripView trip={trip} data={data} density={density} back={back} />
}

function TripView({
  trip,
  data,
  density,
  back,
}: {
  trip: Trip
  data: ClosetData
  density: Density
  back: ReactNode
}) {
  const navigate = useNavigate()
  const scores = useTripScores(trip, data)
  const upgrades = useTripUpgrades(trip, data)
  const undoableDelete = useUndoableDelete()
  const [editing, setEditing] = useState(false)
  const { start, end, count } = tripDates(trip)
  const tripId = trip.id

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
      <div className="flex flex-col gap-14">
        <Itinerary trip={trip} />
        <section className="flex flex-col gap-6">
          <header className="flex items-baseline justify-between">
            <h2 className="font-heading text-base font-medium">Day by day</h2>
            <span className="text-xs text-muted-foreground">
              Open a day to compare your looks with a stylist’s
            </span>
          </header>
          <div className={cn('grid', densityGrids[density])}>
            {tripDays(trip).map((day) => (
              <DayCard
                key={day.date}
                tripId={tripId}
                day={day}
                data={data}
                density={density}
                score={scores.day(day.date)}
                gain={Math.max(0, ...day.looks.map(({ look }) => upgrades.of(look)?.gain ?? 0))}
              />
            ))}
          </div>
        </section>
      </div>
      <TripDialog open={editing} trip={trip} onOpenChange={setEditing} />
    </Page>
  )
}

function Itinerary({ trip }: { trip: Trip }) {
  const rows = trip.days.filter((row) => row.places || row.dressCode || row.vibe)
  if (rows.length === 0 && !trip.notes) return null
  return (
    <section className="flex flex-col gap-5">
      <header>
        <h2 className="font-heading text-base font-medium">Itinerary</h2>
      </header>
      {trip.notes && <p className="max-w-4xl text-sm text-muted-foreground">{trip.notes}</p>}
      {rows.length > 0 && (
        <Table className="table-fixed">
          <TableHeader>
            <TableRow>
              <TableHead className="w-40">Day</TableHead>
              <TableHead>Places</TableHead>
              <TableHead className="w-2/5">Dress code and vibe</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row, index) => (
              <TableRow key={`${row.date}-${row.label ?? ''}-${index}`} className="align-top">
                <TableCell className="align-top">
                  <Link
                    to="/trips/$tripId/$date"
                    params={{ tripId: trip.id, date: row.date }}
                    className="flex flex-col underline-offset-4 hover:underline"
                  >
                    <span>
                      {formatWeekday(row.date)} {formatShortDate(row.date)}
                    </span>
                    {row.label && <span className="text-muted-foreground">{row.label}</span>}
                  </Link>
                </TableCell>
                <TableCell className="align-top whitespace-normal">{row.places}</TableCell>
                <TableCell className="align-top whitespace-normal text-muted-foreground">
                  {row.dressCode && <span className="block text-foreground">{row.dressCode}</span>}
                  {row.vibe}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </section>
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

type DayCardProps = {
  tripId: string
  day: TripDate
  data: ClosetData
  density: Density
  score: Score | undefined
  gain: number
}

function DayCard({ tripId, day, data, density, score, gain }: DayCardProps) {
  const dressCodes = [...new Set(day.rows.flatMap((row) => (row.dressCode ? [row.dressCode] : [])))]
  return (
    <Card size="sm" className="relative pt-0">
      <OutfitCollage items={dayCover(day, data)} className="aspect-[4/5] rounded-none" />
      <CardHeader>
        <CardTitle className="truncate">
          {formatWeekday(day.date)} {formatShortDate(day.date)}
        </CardTitle>
        <CardDescription className="truncate">
          {[plural(day.looks.length, 'look'), density !== 'compact' && dressCodes.join(' / ')]
            .filter(Boolean)
            .join(' · ')}
        </CardDescription>
        {density === 'comfortable' && (
          <CardDescription className="truncate text-foreground">
            {day.looks.map(({ look }) => look.label).join(' · ')}
          </CardDescription>
        )}
        {(score || gain > 0) && (
          <CardAction className="relative z-10 flex items-center gap-2">
            {score && (
              <ScoreBadge
                score={score}
                label="Day score"
                subject={`${formatWeekday(day.date)} ${formatShortDate(day.date)}`}
              />
            )}
            {gain > 0 && (
              <span
                title="A better look is waiting on this day"
                className="text-xs font-medium text-success tabular-nums"
              >
                +{formatScore(gain)}
              </span>
            )}
          </CardAction>
        )}
      </CardHeader>
      <Link
        to="/trips/$tripId/$date"
        params={{ tripId, date: day.date }}
        aria-label={`${formatWeekday(day.date)} ${formatShortDate(day.date)}`}
        className="absolute inset-0 rounded-xl"
      />
    </Card>
  )
}
