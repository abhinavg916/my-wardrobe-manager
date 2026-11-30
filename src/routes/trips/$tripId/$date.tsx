import { createFileRoute } from '@tanstack/react-router'
import { ClosetSkeleton } from '@/features/items/closet-skeleton'
import { loadClosetData } from '@/features/items/use-closet-data'
import { TripDayPage } from '@/features/trips/trip-day-page'
import { tripsQuery } from '@/lib/api/queries'

export const Route = createFileRoute('/trips/$tripId/$date')({
  loader: ({ context }) =>
    Promise.all([
      loadClosetData(context.queryClient),
      context.queryClient.ensureQueryData(tripsQuery),
    ]),
  pendingComponent: ClosetSkeleton,
  component: TripDayRoute,
})

function TripDayRoute() {
  const { tripId, date } = Route.useParams()
  return <TripDayPage key={`${tripId}-${date}`} tripId={tripId} date={date} />
}
