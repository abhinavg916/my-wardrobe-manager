import { useSuspenseQuery } from '@tanstack/react-query'
import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import { PlusIcon } from '@/components/icons/animated-icons'
import { MapPin } from 'lucide-react'
import { useState } from 'react'
import { toLocalIsoDate } from '#shared/calendar/dates.ts'
import type { Trip } from '#shared/model/schema.ts'
import { EmptyState, Page } from '@/components/layout/page'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { usePendingDeletes } from '@/lib/pending-deletes'
import { readOnly } from '@/lib/read-only'
import { tripsQuery } from '@/lib/api/queries'
import { formatDateRange, formatShortDate, formatWeekday } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { ClosetData } from '@/common/closet-data'
import { useClosetData } from '@/common/closet-data'
import { weatherLabels } from '@/common/labels'
import { formatScore, ScoreBadge } from '@/common/score-badge'
import { scoreTone } from '@/common/tones'
import type { TripDate, TripStatus } from './trip-utils'
import { lookOutfit, tripDates, tripDays, tripStatus } from './trip-utils'
import {
  Badge,
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  toneText,
} from '@/components/ui/display'
import { TripDialog } from './trip-dialog'
import type { TripScores } from './use-trip-scores'
import { useTripScores } from './use-trip-scores'
import type { TripUpgrades } from './use-trip-upgrades'
import { useTripUpgrades } from './use-trip-upgrades'

export function TripsPage() {
  const data = useClosetData()
  const { data: allTrips } = useSuspenseQuery(tripsQuery)
  const pending = usePendingDeletes()
  const [creating, setCreating] = useState(false)
  const search = useSearch({ from: '/trips/' })
  const navigate = useNavigate({ from: '/trips/' })
  const dialogOpen = creating || (search.open === 'new' && !readOnly)
  const setDialogOpen = (open: boolean) => {
    setCreating(open)
    if (!open && search.open) void navigate({ search: {}, replace: true })
  }
  const trips = allTrips.filter((trip) => !pending.has(trip.id))
  const startOf = (trip: Trip) => tripDates(trip).start ?? ''
  const withStatus = trips.map((trip) => ({ trip, status: tripStatus(trip) }))
  const coming = withStatus
    .filter(({ status }) => status.when !== 'past')
    .sort((a, b) => startOf(a.trip).localeCompare(startOf(b.trip)))
  const past = withStatus
    .filter(({ status }) => status.when === 'past')
    .sort((a, b) => startOf(b.trip).localeCompare(startOf(a.trip)))
  const groups = [
    { title: 'Upcoming', trips: coming },
    { title: 'Past', trips: past },
  ].filter((group) => group.trips.length > 0)

  return (
    <Page
      bare
      title="Trips"
      actions={
        !readOnly && (
          <Button
            size="sm"
            variant="secondary"
            animatedIcon={PlusIcon}
            onClick={() => setCreating(true)}
          >
            New trip
          </Button>
        )
      }
    >
      {trips.length === 0 ? (
        <EmptyState
          icon={MapPin}
          title="No trips yet"
          description="Plan your looks day by day."
          action={
            !readOnly && (
              <Button variant="primary" onClick={() => setCreating(true)}>
                New trip
              </Button>
            )
          }
        />
      ) : (
        <div className="flex flex-col gap-14">
          {groups.map((group) => (
            <section key={group.title} className="flex flex-col gap-6">
              {groups.length > 1 && (
                <h2 className="font-heading text-base font-medium">{group.title}</h2>
              )}
              {group.trips.map(({ trip, status }) => (
                <TripCard key={trip.id} trip={trip} status={status} data={data} />
              ))}
            </section>
          ))}
        </div>
      )}
      <TripDialog open={dialogOpen} onOpenChange={setDialogOpen} />
    </Page>
  )
}

function TripCard({ trip, status, data }: { trip: Trip; status: TripStatus; data: ClosetData }) {
  const { start, end } = tripDates(trip)
  const scores = useTripScores(trip, data)
  const past = status.when === 'past'
  return (
    <Card>
      <CardHeader className="group/trip relative">
        <CardTitle>
          <span className="underline-offset-4 group-hover/trip:underline">{trip.name}</span>
        </CardTitle>
        <CardDescription>
          {[
            trip.destination,
            start && end ? formatDateRange(start, end) : null,
            trip.climate && `${weatherLabels[trip.climate]} weather`,
          ]
            .filter(Boolean)
            .join(' · ')}
        </CardDescription>
        <CardAction className="relative z-10 flex items-center gap-4">
          {!past && (
            <Badge tone={status.when === 'ongoing' ? 'success' : 'outline'}>{status.label}</Badge>
          )}
          <ScoreBadge score={scores.trip} label="Trip score" subject={trip.name} size="lg" />
        </CardAction>
        <Link
          to="/trips/$tripId"
          params={{ tripId: trip.id }}
          aria-label={trip.name}
          className="absolute inset-0"
        />
      </CardHeader>
      {!past && (
        <CardContent>
          <TripDays trip={trip} data={data} scores={scores} />
        </CardContent>
      )}
    </Card>
  )
}

function TripDays({ trip, data, scores }: { trip: Trip; data: ClosetData; scores: TripScores }) {
  const upgrades = useTripUpgrades(trip, data)
  const today = toLocalIsoDate()
  return (
    <Table className="table-fixed">
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead className="w-32">Day</TableHead>
          <TableHead>Plan</TableHead>
          <TableHead className="w-56">Looks</TableHead>
          <TableHead className="w-16 text-right">Score</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {tripDays(trip).map((day) => (
          <DayRow
            key={day.date}
            trip={trip}
            day={day}
            isToday={day.date === today}
            data={data}
            scores={scores}
            upgrades={upgrades}
          />
        ))}
      </TableBody>
    </Table>
  )
}

function DayRow({
  trip,
  day,
  isToday,
  data,
  scores,
  upgrades,
}: {
  trip: Trip
  day: TripDate
  isToday: boolean
  data: ClosetData
  scores: TripScores
  upgrades: TripUpgrades
}) {
  const dressed = day.looks.some(({ look }) => lookOutfit(look.outfitId, data))
  const score = dressed ? scores.day(day.date) : undefined
  const parts = day.rows.length > 1
  const places = day.rows
    .flatMap((row) =>
      row.places ? [parts && row.label ? `${row.label}: ${row.places}` : row.places] : [],
    )
    .join(' · ')
  const dressCodes = day.rows.flatMap((row) => row.dressCode ?? []).join(' · ')
  return (
    <TableRow className="relative" data-state={isToday ? 'selected' : undefined}>
      <TableCell className="align-top">
        <span className="flex flex-col items-start gap-1.5">
          <Link
            to="/trips/$tripId/$date"
            params={{ tripId: trip.id, date: day.date }}
            className="font-medium underline-offset-4 after:absolute after:inset-0 hover:underline"
          >
            {formatWeekday(day.date)} {formatShortDate(day.date)}
          </Link>
          {isToday && <Badge tone="success">Today</Badge>}
        </span>
      </TableCell>
      <TableCell className="align-top whitespace-normal">
        <span className="flex flex-col gap-1">
          {places && <span>{places}</span>}
          {dressCodes && <span className="text-xs text-muted-foreground">{dressCodes}</span>}
        </span>
      </TableCell>
      <TableCell className="align-top whitespace-normal">
        <ul className="flex flex-col gap-1">
          {day.looks.map(({ look }, index) => {
            const outfit = lookOutfit(look.outfitId, data)
            const gain = readOnly ? 0 : (upgrades.of(look)?.gain ?? 0)
            return (
              <li key={`${look.label}-${index}`} className="flex items-baseline gap-2">
                <span className={cn(!outfit && 'text-muted-foreground')}>{look.label}</span>
                {!outfit && <span className="text-xs text-muted-foreground">No outfit</span>}
                {gain > 0 && (
                  <span className="text-xs text-success tabular-nums">
                    {outfit ? `+${formatScore(gain)} better look` : 'Look found'}
                  </span>
                )}
              </li>
            )
          })}
        </ul>
      </TableCell>
      <TableCell className="text-right align-top tabular-nums">
        {score && (
          <span className={toneText[scoreTone(score.value)]}>{formatScore(score.value)}</span>
        )}
      </TableCell>
    </TableRow>
  )
}
