import { createFileRoute, Link } from '@tanstack/react-router'
import { SearchX } from 'lucide-react'
import { EmptyState, Page } from '@/components/layout/page'
import { buttonClasses } from '@/components/ui/button'
import { ClosetSkeleton } from '@/features/items/closet-skeleton'
import { loadClosetData, useClosetData } from '@/features/items/use-closet-data'
import { OutfitBuilder } from '@/features/outfits/outfit-builder'

export const Route = createFileRoute('/outfits/$outfitId/edit')({
  loader: ({ context }) => loadClosetData(context.queryClient),
  pendingComponent: ClosetSkeleton,
  component: EditOutfitRoute,
})

function EditOutfitRoute() {
  const { outfitId } = Route.useParams()
  const outfit = useClosetData().outfits.find((candidate) => candidate.id === outfitId)
  if (!outfit) {
    return (
      <Page title="Outfit not found">
        <EmptyState
          icon={SearchX}
          title="This outfit doesn't exist"
          action={
            <Link to="/outfits" className={buttonClasses('secondary')}>
              All outfits
            </Link>
          }
        />
      </Page>
    )
  }
  return <OutfitBuilder key={outfit.id} outfit={outfit} />
}
