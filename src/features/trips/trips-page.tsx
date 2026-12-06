import { useSuspenseQuery } from '@tanstack/react-query'
import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import { PlusIcon } from 'lucide-animated'
import { MapPin } from 'lucide-react'
import { useState } from 'react'
import type { Trip } from '#shared/model/schema.ts'
import { EmptyState, Page } from '@/components/layout/page'
import { Button } from '@/components/ui/button'
import { usePendingDeletes } from '@/lib/pending-deletes'
import { readOnly } from '@/lib/read-only'
import { tripsQuery } from '@/lib/api/queries'
import { formatDateRange, plural } from '@/lib/format'
import type { ClosetData } from '@/common/closet-data'
import { useClosetData } from '@/common/closet-data'
import { OutfitCollage } from '@/common/outfit-collage'
import { outfitItems } from '@/common/outfit-items'
import { ScoreBadge } from '@/common/score-badge'
import { tripDates, tripLooks, tripOutfits } from './trip-utils'
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/display'
import { TripDialog } from './trip-dialog'
import { useTripScores } from './use-trip-scores'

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
  const sorted = [...trips].sort((a, b) =>
    (tripDates(b).start ?? '').localeCompare(tripDates(a).start ?? ''),
  )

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
        <div className="flex flex-col gap-6">
          {sorted.map((trip) => (
            <TripCard key={trip.id} trip={trip} data={data} />
          ))}
        </div>
      )}
      <TripDialog open={dialogOpen} onOpenChange={setDialogOpen} />
    </Page>
  )
}

function TripCard({ trip, data }: { trip: Trip; data: ClosetData }) {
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
          ]
            .filter(Boolean)
            .join(' · ')}
        </CardDescription>
        <CardAction className="relative z-10">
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
      <Link
        to="/trips/$tripId"
        params={{ tripId: trip.id }}
        aria-label={trip.name}
        className="absolute inset-0 rounded-xl"
      />
    </Card>
  )
}
