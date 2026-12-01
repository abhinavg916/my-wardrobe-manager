import { createFileRoute } from '@tanstack/react-router'
import { ClosetSkeleton } from '@/features/closet/closet-skeleton'
import { RequestsPage } from '@/features/requests/requests-page'
import { loadClosetData } from '@/common/closet-data'
import { requestsQuery } from '@/lib/api/queries'

export const Route = createFileRoute('/requests/')({
  loader: ({ context }) =>
    Promise.all([
      loadClosetData(context.queryClient),
      context.queryClient.ensureQueryData(requestsQuery),
    ]),
  pendingComponent: ClosetSkeleton,
  component: RequestsPage,
})
