import { createFileRoute } from '@tanstack/react-router'
import { ClosetSkeleton } from '@/features/items/closet-skeleton'
import { ItemDetailPage } from '@/features/items/item-detail-page'
import { loadClosetData } from '@/features/items/use-closet-data'

export const Route = createFileRoute('/items/$itemId')({
  loader: ({ context }) => loadClosetData(context.queryClient),
  pendingComponent: ClosetSkeleton,
  component: ItemRoute,
})

function ItemRoute() {
  const { itemId } = Route.useParams()
  return <ItemDetailPage key={itemId} itemId={itemId} />
}
