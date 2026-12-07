import { createFileRoute, redirect } from '@tanstack/react-router'
import type * as z from 'zod'
import { BrandPage } from '@/features/brands/brand-page'
import { brandSearchSchema } from '@/features/brands/search'
import { ClosetSkeleton } from '@/features/closet/closet-skeleton'
import { loadClosetData } from '@/common/closet-data'
import { rememberSearch } from '@/lib/remembered-search'

const rememberView = rememberSearch<z.infer<typeof brandSearchSchema>>({
  scope: () => 'brand-view',
  pick: ({ density }) => ({ density }),
  parse: (value) => brandSearchSchema.safeParse(value).data,
})

export const Route = createFileRoute('/brands/$brandId')({
  validateSearch: brandSearchSchema,
  beforeLoad: ({ search, params, cause }) => {
    const restored = rememberView(search, cause)
    if (restored)
      throw redirect({ to: '/brands/$brandId', params, search: restored, replace: true })
  },
  loader: ({ context }) => loadClosetData(context.queryClient),
  pendingComponent: ClosetSkeleton,
  component: BrandRoute,
})

function BrandRoute() {
  const { brandId } = Route.useParams()
  return <BrandPage key={brandId} brandId={brandId} />
}
