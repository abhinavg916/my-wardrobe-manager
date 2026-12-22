import { createFileRoute } from '@tanstack/react-router'
import { ClosetSkeleton } from '@/features/closet/closet-skeleton'
import { BillsPage } from '@/features/bills/bills-page'
import { billsQuery } from '@/lib/api/queries'

export const Route = createFileRoute('/bills/')({
  loader: ({ context }) => context.queryClient.ensureQueryData(billsQuery),
  pendingComponent: ClosetSkeleton,
  component: BillsPage,
})
