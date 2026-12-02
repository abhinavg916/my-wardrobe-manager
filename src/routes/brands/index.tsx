import { createFileRoute, redirect } from '@tanstack/react-router'
import { BrandsPage } from '@/features/brands/brands-page'
import type { BrandsSearch } from '@/features/brands/search'
import { brandsSearchSchema } from '@/features/brands/search'
import { ClosetSkeleton } from '@/features/closet/closet-skeleton'
import { loadClosetData } from '@/common/closet-data'
import { rememberSearch } from '@/lib/remembered-search'

const rememberView = rememberSearch<BrandsSearch>({
  scope: () => 'brands',
  pick: (search) => search,
  parse: (value) => brandsSearchSchema.safeParse(value).data,
})

export const Route = createFileRoute('/brands/')({
  validateSearch: brandsSearchSchema,
  beforeLoad: ({ search, cause }) => {
    const restored = rememberView(search, cause)
    if (restored) throw redirect({ to: '/brands', search: restored, replace: true })
  },
  loader: ({ context }) => loadClosetData(context.queryClient),
  pendingComponent: ClosetSkeleton,
  component: BrandsPage,
})
