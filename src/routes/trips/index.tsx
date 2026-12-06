import { createFileRoute } from '@tanstack/react-router'
import { ClosetSkeleton } from '@/features/closet/closet-skeleton'
import { loadClosetData } from '@/common/closet-data'
import { TripsPage } from '@/features/trips/trips-page'
import { tripsSearchSchema } from '@/features/trips/trip-utils'
import { feedbackQuery, tripsQuery } from '@/lib/api/queries'

export const Route = createFileRoute('/trips/')({
  validateSearch: tripsSearchSchema,
  loader: ({ context }) =>
    Promise.all([
      loadClosetData(context.queryClient),
      context.queryClient.ensureQueryData(tripsQuery),
      context.queryClient.ensureQueryData(feedbackQuery),
    ]),
  pendingComponent: ClosetSkeleton,
  component: TripsPage,
})
