import { createFileRoute } from '@tanstack/react-router'
import { BrandsPage, brandsSearchSchema } from '@/features/brands/brands-page'
import { ClosetSkeleton } from '@/features/items/closet-skeleton'
import { loadClosetData } from '@/features/items/use-closet-data'

export const Route = createFileRoute('/brands')({
  validateSearch: brandsSearchSchema,
  loader: ({ context }) => loadClosetData(context.queryClient),
  pendingComponent: ClosetSkeleton,
  component: BrandsPage,
})
