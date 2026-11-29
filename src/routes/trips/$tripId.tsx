import { createFileRoute } from '@tanstack/react-router'
import { ClosetSkeleton } from '@/features/items/closet-skeleton'
import { loadClosetData } from '@/features/items/use-closet-data'
import { TripPage } from '@/features/trips/trip-page'
import { tripsQuery } from '@/lib/api/queries'

export const Route = createFileRoute('/trips/$tripId')({
  loader: ({ context }) =>
    Promise.all([
      loadClosetData(context.queryClient),
      context.queryClient.ensureQueryData(tripsQuery),
    ]),
  pendingComponent: ClosetSkeleton,
  component: TripRoute,
})

function TripRoute() {
  const { tripId } = Route.useParams()
  return <TripPage key={tripId} tripId={tripId} />
}
