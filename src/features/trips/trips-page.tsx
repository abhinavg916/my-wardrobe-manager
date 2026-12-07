import { useSuspenseQuery } from '@tanstack/react-query'
import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import { PlusIcon } from '@/components/icons/animated-icons'
import { MapPin } from 'lucide-react'
import { useState } from 'react'
import { toLocalIsoDate } from '#shared/calendar/dates.ts'
import type { Trip } from '#shared/model/schema.ts'
import { EmptyState, Page } from '@/components/layout/page'
import { Button } from '@/components/ui/button'
import { usePendingDeletes } from '@/lib/pending-deletes'
import { readOnly } from '@/lib/read-only'
import { tripsQuery } from '@/lib/api/queries'
import { formatDateRange, plural } from '@/lib/format'
import type { ClosetData } from '@/common/closet-data'
import { useClosetData } from '@/common/closet-data'
import { weatherLabels } from '@/common/labels'
import { OutfitCollage } from '@/common/outfit-collage'
import { outfitItems } from '@/common/outfit-items'
import { ScoreBadge } from '@/common/score-badge'
import type { TripStatus } from './trip-utils'
import { lookOutfit, tripDates, tripDays, tripLooks, tripOutfits, tripStatus } from './trip-utils'
import {
  Badge,
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/display'
import { TripDialog } from './trip-dialog'
import { useTripScores } from './use-trip-scores'
import { useTripUpgrades } from './use-trip-upgrades'

const PREVIEW_LOOKS = 8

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
      subtitle={plural(trips.length, 'trip')}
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
  const { start, end, count } = tripDates(trip)
  const outfits = tripOutfits(trip, data)
  const scores = useTripScores(trip, data)
  return (
    <Card className="relative">
      <CardHeader>
        <CardTitle>{trip.name}</CardTitle>
        <CardDescription>
          {[
            trip.destination,
            start && end ? formatDateRange(start, end) : null,
            plural(count, 'day'),
            plural(tripLooks(trip).length, 'look'),
            trip.climate && `${weatherLabels[trip.climate]} weather`,
          ]
            .filter(Boolean)
            .join(' · ')}
        </CardDescription>
        <CardAction className="relative z-10 flex items-center gap-4">
          {status.when !== 'past' && (
            <Badge tone={status.when === 'ongoing' ? 'success' : 'outline'}>{status.label}</Badge>
          )}
          <ScoreBadge score={scores.trip} label="Trip score" subject={trip.name} size="lg" />
        </CardAction>
      </CardHeader>
      <CardContent className="grid grid-cols-8 gap-2">
        {outfits.slice(0, PREVIEW_LOOKS).map((outfit) => (
          <OutfitCollage
            key={outfit.id}
            items={outfitItems(outfit, data)}
            className="aspect-[4/5]"
          />
        ))}
      </CardContent>
      {status.when !== 'past' && <TripToDo trip={trip} data={data} />}
      <Link
        to="/trips/$tripId"
        params={{ tripId: trip.id }}
        aria-label={trip.name}
        className="absolute inset-0 rounded-xl"
      />
    </Card>
  )
}

function TripToDo({ trip, data }: { trip: Trip; data: ClosetData }) {
  const upgrades = useTripUpgrades(trip, data)
  const today = tripDays(trip).find((day) => day.date === toLocalIsoDate())
  const missing = readOnly
    ? 0
    : tripLooks(trip).filter((look) => !lookOutfit(look.outfitId, data)).length
  const better = readOnly ? 0 : upgrades.count
  if (!today && missing === 0 && better === 0) return null
  return (
    <CardFooter className="gap-4 text-xs">
      {today && (
        <Link
          to="/trips/$tripId/$date"
          params={{ tripId: trip.id, date: today.date }}
          className="relative z-10 font-medium underline-offset-4 hover:underline"
        >
          Today: {today.looks.map(({ look }) => look.label).join(' · ')}
        </Link>
      )}
      {missing > 0 && (
        <span>{missing === 1 ? '1 look needs an outfit' : `${missing} looks need an outfit`}</span>
      )}
      {better > 0 && (
        <span className="text-success">
          {better === 1
            ? 'The stylist found a better look'
            : `The stylist found ${better} better looks`}
        </span>
      )}
    </CardFooter>
  )
}
