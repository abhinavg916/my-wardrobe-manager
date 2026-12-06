import { createFileRoute } from '@tanstack/react-router'
import * as z from 'zod'
import { ClosetSkeleton } from '@/features/closet/closet-skeleton'
import { loadClosetData } from '@/common/closet-data'
import { OutfitBuilder } from '@/features/outfits/outfit-builder'

export const Route = createFileRoute('/outfits/new')({
  validateSearch: z.object({
    item: z
      .union([z.string(), z.array(z.string())])
      .optional()
      .catch(undefined),
  }),
  loader: ({ context }) => loadClosetData(context.queryClient),
  pendingComponent: ClosetSkeleton,
  component: NewOutfitRoute,
})

function NewOutfitRoute() {
  const { item } = Route.useSearch()
  return <OutfitBuilder initialItemIds={item === undefined ? [] : [item].flat()} />
}
