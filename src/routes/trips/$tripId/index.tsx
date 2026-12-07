import { createFileRoute } from '@tanstack/react-router'
import { ClosetSkeleton } from '@/features/closet/closet-skeleton'
import { loadClosetData } from '@/common/closet-data'
import { TripPage } from '@/features/trips/trip-page'
import { feedbackQuery, tripsQuery } from '@/lib/api/queries'

export const Route = createFileRoute('/trips/$tripId/')({
  loader: ({ context }) =>
    Promise.all([
      loadClosetData(context.queryClient),
      context.queryClient.ensureQueryData(tripsQuery),
      context.queryClient.ensureQueryData(feedbackQuery),
    ]),
  pendingComponent: ClosetSkeleton,
  component: TripRoute,
})

function TripRoute() {
  const { tripId } = Route.useParams()
  return <TripPage key={tripId} tripId={tripId} />
}
