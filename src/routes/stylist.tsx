import { createFileRoute } from '@tanstack/react-router'
import { ClosetSkeleton } from '@/features/items/closet-skeleton'
import { loadClosetData } from '@/features/items/use-closet-data'
import { stylistSearchSchema } from '@/features/stylist/stylist-context'
import { StylistPage } from '@/features/stylist/stylist-page'

export const Route = createFileRoute('/stylist')({
  validateSearch: stylistSearchSchema,
  loader: ({ context }) => loadClosetData(context.queryClient),
  pendingComponent: ClosetSkeleton,
  component: StylistPage,
})
