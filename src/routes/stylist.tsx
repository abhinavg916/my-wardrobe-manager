import { createFileRoute } from '@tanstack/react-router'
import { ClosetSkeleton } from '@/features/closet/closet-skeleton'
import { loadClosetData } from '@/common/closet-data'
import { outfitIdeasSearchSchema } from '@/features/stylist/generator/search'
import { StylistPage } from '@/features/stylist/stylist-page'
import { feedbackQuery, profileQuery, tripsQuery } from '@/lib/api/queries'

export const Route = createFileRoute('/stylist')({
  validateSearch: outfitIdeasSearchSchema,
  loader: ({ context }) =>
    Promise.all([
      loadClosetData(context.queryClient),
      context.queryClient.ensureQueryData(feedbackQuery),
      context.queryClient.ensureQueryData(tripsQuery),
      context.queryClient.ensureQueryData(profileQuery),
    ]),
  pendingComponent: ClosetSkeleton,
  component: StylistPage,
})
