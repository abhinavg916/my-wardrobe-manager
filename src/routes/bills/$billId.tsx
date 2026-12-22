import { createFileRoute } from '@tanstack/react-router'
import { ClosetSkeleton } from '@/features/closet/closet-skeleton'
import { BillPage } from '@/features/bills/bill-page'
import { loadClosetData } from '@/common/closet-data'
import { billsQuery } from '@/lib/api/queries'

export const Route = createFileRoute('/bills/$billId')({
  loader: ({ context }) =>
    Promise.all([
      loadClosetData(context.queryClient),
      context.queryClient.ensureQueryData(billsQuery),
    ]),
  pendingComponent: ClosetSkeleton,
  component: BillRoute,
})

function BillRoute() {
  const { billId } = Route.useParams()
  return <BillPage key={billId} billId={billId} />
}
