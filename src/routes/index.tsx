import { createFileRoute } from '@tanstack/react-router'
import { ClosetPage } from '@/features/items/closet-page'
import { ClosetSkeleton } from '@/features/items/closet-skeleton'
import { closetSearchSchema } from '@/features/items/search'
import { loadClosetData } from '@/features/items/use-closet-data'

export const Route = createFileRoute('/')({
  validateSearch: closetSearchSchema,
  loader: ({ context }) => loadClosetData(context.queryClient),
  pendingComponent: ClosetSkeleton,
  component: ClosetPage,
})
