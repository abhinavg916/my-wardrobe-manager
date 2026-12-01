import { createFileRoute } from '@tanstack/react-router'
import { ClosetSkeleton } from '@/features/closet/closet-skeleton'
import { loadClosetData } from '@/common/closet-data'
import { OutfitDetailPage } from '@/features/outfits/outfit-detail-page'

export const Route = createFileRoute('/outfits/$outfitId/')({
  loader: ({ context }) => loadClosetData(context.queryClient),
  pendingComponent: ClosetSkeleton,
  component: OutfitRoute,
})

function OutfitRoute() {
  const { outfitId } = Route.useParams()
  return <OutfitDetailPage key={outfitId} outfitId={outfitId} />
}
