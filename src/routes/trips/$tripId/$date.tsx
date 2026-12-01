import { createFileRoute } from '@tanstack/react-router'
import { ClosetSkeleton } from '@/features/closet/closet-skeleton'
import { loadClosetData } from '@/common/closet-data'
import { TripDayPage } from '@/features/trips/trip-day-page'
import { feedbackQuery, tripsQuery } from '@/lib/api/queries'

export const Route = createFileRoute('/trips/$tripId/$date')({
  loader: ({ context }) =>
    Promise.all([
      loadClosetData(context.queryClient),
      context.queryClient.ensureQueryData(tripsQuery),
      context.queryClient.ensureQueryData(feedbackQuery),
    ]),
  pendingComponent: ClosetSkeleton,
  component: TripDayRoute,
})

function TripDayRoute() {
  const { tripId, date } = Route.useParams()
  return <TripDayPage key={`${tripId}-${date}`} tripId={tripId} date={date} />
}
