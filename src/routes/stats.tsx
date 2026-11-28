import { createFileRoute } from '@tanstack/react-router'
import { ClosetSkeleton } from '@/features/items/closet-skeleton'
import { loadClosetData } from '@/features/items/use-closet-data'
import { StatsPage } from '@/features/stats/stats-page'

export const Route = createFileRoute('/stats')({
  loader: ({ context }) => loadClosetData(context.queryClient),
  pendingComponent: ClosetSkeleton,
  component: StatsPage,
})
