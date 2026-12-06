import { useSuspenseQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { MapPin } from 'lucide-react'
import type { Trip } from '#shared/model/schema.ts'
import { EmptyState, Page } from '@/components/layout/page'
import { tripsQuery } from '@/lib/api/queries'
import { formatDateRange, plural } from '@/lib/format'
import type { ClosetData } from '@/common/closet-data'
import { useClosetData } from '@/common/closet-data'
import { OutfitCollage } from '@/common/outfit-collage'
import { outfitItems } from '@/common/outfit-items'
import { ScoreBadge } from '@/common/score-badge'
import { tripDates, tripLooks, tripOutfits } from './trip-utils'
import { useTripScores } from './use-trip-scores'

const PREVIEW_LOOKS = 6

export function TripsPage() {
  const data = useClosetData()
  const { data: trips } = useSuspenseQuery(tripsQuery)
  const sorted = [...trips].sort((a, b) =>
    (tripDates(b).start ?? '').localeCompare(tripDates(a).start ?? ''),
  )

  return (
    <Page bare title="Trips" subtitle={plural(trips.length, 'trip')}>
      {trips.length === 0 ? (
        <EmptyState
          icon={MapPin}
          title="No trips yet"
          description="A trip plans your looks day by day, from the outfits you've saved."
        />
      ) : (
        <div className="flex flex-col gap-6">
          {sorted.map((trip) => (
            <TripCard key={trip.id} trip={trip} data={data} />
          ))}
        </div>
      )}
    </Page>
  )
}

function TripCard({ trip, data }: { trip: Trip; data: ClosetData }) {
  const { start, end, count } = tripDates(trip)
  const outfits = tripOutfits(trip, data)
  const scores = useTripScores(trip, data)
  return (
    <article className="group relative grid grid-cols-[15rem_minmax(0,1fr)] gap-8 border border-border p-6 transition-colors hover:border-foreground">
      <div className="flex flex-col gap-2">
        <h2 className="font-heading text-base font-medium">{trip.name}</h2>
        <p className="text-xs text-muted-foreground">
          {[trip.destination, start && end ? formatDateRange(start, end) : null]
            .filter(Boolean)
            .join(' · ')}
        </p>
        <p className="text-xs text-muted-foreground">
          {plural(count, 'day')} · {plural(tripLooks(trip).length, 'look')}
        </p>
        <div className="relative z-10 mt-auto w-fit pt-4">
          <ScoreBadge score={scores.trip} label="Trip score" subject={trip.name} size="lg" />
        </div>
      </div>
      <div className="grid grid-cols-6 gap-2">
        {outfits.slice(0, PREVIEW_LOOKS).map((outfit) => (
          <OutfitCollage
            key={outfit.id}
            items={outfitItems(outfit, data)}
            className="aspect-[4/5]"
          />
        ))}
      </div>
      <Link
        to="/trips/$tripId"
        params={{ tripId: trip.id }}
        aria-label={trip.name}
        className="absolute inset-0 outline-offset-4"
      />
    </article>
  )
}
