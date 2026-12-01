import { createFileRoute } from '@tanstack/react-router'
import { BrandsPage } from '@/features/brands/brands-page'
import { ClosetSkeleton } from '@/features/closet/closet-skeleton'
import { loadClosetData } from '@/common/closet-data'

export const Route = createFileRoute('/brands/')({
  loader: ({ context }) => loadClosetData(context.queryClient),
  pendingComponent: ClosetSkeleton,
  component: BrandsPage,
})
