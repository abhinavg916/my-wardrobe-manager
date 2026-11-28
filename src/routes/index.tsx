import { createFileRoute } from '@tanstack/react-router'
import * as z from 'zod'
import { ItemStatusSchema } from '#shared/schema.ts'
import { EmptyState, Page } from '@/components/layout/page'
import { Heart, Shirt } from 'lucide-react'

const closetSearchSchema = z.object({
  status: ItemStatusSchema.optional().catch(undefined),
})

export const Route = createFileRoute('/')({
  validateSearch: closetSearchSchema,
  component: ClosetPage,
})

function ClosetPage() {
  const { status } = Route.useSearch()
  const isWishlist = status === 'wishlist'
  return (
    <Page title={isWishlist ? 'Wishlist' : 'Closet'}>
      <EmptyState
        icon={isWishlist ? Heart : Shirt}
        title={isWishlist ? 'Nothing on your wishlist yet' : 'Your closet is empty'}
        description="The items grid, filters and the add-item dialog arrive in phase 3."
      />
    </Page>
  )
}
