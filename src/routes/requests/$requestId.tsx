import { createFileRoute } from '@tanstack/react-router'
import { ClosetSkeleton } from '@/features/closet/closet-skeleton'
import { RequestPage } from '@/features/requests/request-page'
import { loadClosetData } from '@/common/closet-data'
import { requestsQuery } from '@/lib/api/queries'

export const Route = createFileRoute('/requests/$requestId')({
  loader: ({ context }) =>
    Promise.all([
      loadClosetData(context.queryClient),
      context.queryClient.ensureQueryData(requestsQuery),
    ]),
  pendingComponent: ClosetSkeleton,
  component: RequestRoute,
})

function RequestRoute() {
  const { requestId } = Route.useParams()
  return <RequestPage key={requestId} requestId={requestId} />
}
