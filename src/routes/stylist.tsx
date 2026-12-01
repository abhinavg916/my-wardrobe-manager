import { createFileRoute } from '@tanstack/react-router'
import { ClosetSkeleton } from '@/features/closet/closet-skeleton'
import { loadClosetData } from '@/common/closet-data'
import { stylistSearchSchema } from '@/features/stylist/search'
import { StylistPage } from '@/features/stylist/stylist-page'

export const Route = createFileRoute('/stylist')({
  validateSearch: stylistSearchSchema,
  loader: ({ context }) => loadClosetData(context.queryClient),
  pendingComponent: ClosetSkeleton,
  component: StylistPage,
})
