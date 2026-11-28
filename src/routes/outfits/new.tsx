import { createFileRoute } from '@tanstack/react-router'
import * as z from 'zod'
import { ClosetSkeleton } from '@/features/items/closet-skeleton'
import { loadClosetData } from '@/features/items/use-closet-data'
import { OutfitBuilder } from '@/features/outfits/outfit-builder'

export const Route = createFileRoute('/outfits/new')({
  validateSearch: z.object({ item: z.string().optional().catch(undefined) }),
  loader: ({ context }) => loadClosetData(context.queryClient),
  pendingComponent: ClosetSkeleton,
  component: NewOutfitRoute,
})

function NewOutfitRoute() {
  const { item } = Route.useSearch()
  return <OutfitBuilder initialItemIds={item ? [item] : []} />
}
