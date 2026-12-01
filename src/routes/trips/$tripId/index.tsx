import { createFileRoute, redirect } from '@tanstack/react-router'
import type * as z from 'zod'
import { ClosetSkeleton } from '@/features/items/closet-skeleton'
import { loadClosetData } from '@/features/items/use-closet-data'
import { TripPage } from '@/features/trips/trip-page'
import { tripSearchSchema } from '@/features/trips/trip-utils'
import { tripsQuery } from '@/lib/api/queries'
import { rememberSearch } from '@/lib/remembered-search'

const rememberView = rememberSearch<z.infer<typeof tripSearchSchema>>({
  scope: () => 'trip-view',
  pick: ({ density }) => ({ density }),
  parse: (value) => tripSearchSchema.safeParse(value).data,
})

export const Route = createFileRoute('/trips/$tripId/')({
  validateSearch: tripSearchSchema,
  beforeLoad: ({ search, params, cause }) => {
    const restored = rememberView(search, cause)
    if (restored) throw redirect({ to: '/trips/$tripId', params, search: restored, replace: true })
  },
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
