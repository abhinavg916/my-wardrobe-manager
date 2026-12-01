import { createFileRoute } from '@tanstack/react-router'
import { ClosetSkeleton } from '@/features/closet/closet-skeleton'
import { loadClosetData } from '@/common/closet-data'
import { outfitIdeasSearchSchema } from '@/features/outfits/generator/search'
import { OutfitsPage } from '@/features/outfits/outfits-page'
import { feedbackQuery } from '@/lib/api/queries'

export const Route = createFileRoute('/outfits/')({
  validateSearch: outfitIdeasSearchSchema,
  loader: ({ context }) =>
    Promise.all([
      loadClosetData(context.queryClient),
      context.queryClient.ensureQueryData(feedbackQuery),
    ]),
  pendingComponent: ClosetSkeleton,
  component: OutfitsPage,
})
