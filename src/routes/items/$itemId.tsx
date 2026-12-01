import { createFileRoute } from '@tanstack/react-router'
import { ClosetSkeleton } from '@/features/closet/closet-skeleton'
import { ItemDetailPage } from '@/features/closet/item-detail-page'
import { loadClosetData } from '@/common/closet-data'

export const Route = createFileRoute('/items/$itemId')({
  loader: ({ context }) => loadClosetData(context.queryClient),
  pendingComponent: ClosetSkeleton,
  component: ItemRoute,
})

function ItemRoute() {
  const { itemId } = Route.useParams()
  return <ItemDetailPage key={itemId} itemId={itemId} />
}
