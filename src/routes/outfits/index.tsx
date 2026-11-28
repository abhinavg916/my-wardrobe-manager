import { createFileRoute } from '@tanstack/react-router'
import { ClosetSkeleton } from '@/features/items/closet-skeleton'
import { loadClosetData } from '@/features/items/use-closet-data'
import { outfitsSearchSchema } from '@/features/outfits/outfit-utils'
import { OutfitsPage } from '@/features/outfits/outfits-page'

export const Route = createFileRoute('/outfits/')({
  validateSearch: outfitsSearchSchema,
  loader: ({ context }) => loadClosetData(context.queryClient),
  pendingComponent: ClosetSkeleton,
  component: OutfitsPage,
})
