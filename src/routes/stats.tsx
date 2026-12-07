import { createFileRoute } from '@tanstack/react-router'
import { ClosetSkeleton } from '@/features/closet/closet-skeleton'
import { loadClosetData } from '@/common/closet-data'
import { statsSearchSchema } from '@/features/stats/search'
import { StatsPage } from '@/features/stats/stats-page'

export const Route = createFileRoute('/stats')({
  validateSearch: statsSearchSchema,
  loader: ({ context }) => loadClosetData(context.queryClient),
  pendingComponent: ClosetSkeleton,
  component: StatsPage,
})
