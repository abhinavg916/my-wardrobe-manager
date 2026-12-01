import { createFileRoute, redirect } from '@tanstack/react-router'
import type * as z from 'zod'
import { BrandsPage, brandsSearchSchema } from '@/features/brands/brands-page'
import { ClosetSkeleton } from '@/features/items/closet-skeleton'
import { loadClosetData } from '@/features/items/use-closet-data'
import { rememberSearch } from '@/lib/remembered-search'

const rememberFilters = rememberSearch<z.infer<typeof brandsSearchSchema>>({
  scope: () => 'brand-filters',
  pick: ({ segment }) => ({ segment }),
  parse: (value) => brandsSearchSchema.safeParse(value).data,
})

export const Route = createFileRoute('/brands')({
  validateSearch: brandsSearchSchema,
  beforeLoad: ({ search, cause }) => {
    const restored = rememberFilters(search, cause)
    if (restored) throw redirect({ to: '/brands', search: restored, replace: true })
  },
  loader: ({ context }) => loadClosetData(context.queryClient),
  pendingComponent: ClosetSkeleton,
  component: BrandsPage,
})
