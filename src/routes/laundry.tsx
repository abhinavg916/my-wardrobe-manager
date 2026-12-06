import { createFileRoute } from '@tanstack/react-router'
import { ClosetSkeleton } from '@/features/closet/closet-skeleton'
import { LaundryPage } from '@/features/laundry/laundry-page'
import { loadClosetData } from '@/common/closet-data'

export const Route = createFileRoute('/laundry')({
  loader: ({ context }) => loadClosetData(context.queryClient),
  pendingComponent: ClosetSkeleton,
  component: LaundryPage,
})
