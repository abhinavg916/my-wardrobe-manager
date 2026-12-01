import { createFileRoute, redirect } from '@tanstack/react-router'
import { ClosetPage } from '@/features/items/closet-page'
import { ClosetSkeleton } from '@/features/items/closet-skeleton'
import type { ClosetSearch } from '@/features/items/search'
import { closetSearchSchema } from '@/features/items/search'
import { loadClosetData } from '@/features/items/use-closet-data'
import { rememberSearch } from '@/lib/remembered-search'

const rememberFilters = rememberSearch<ClosetSearch>({
  scope: (search) => (search.status === 'wishlist' ? 'wishlist-filters' : 'closet-filters'),
  pick: ({ q: _q, status, ...filters }) =>
    status === 'wishlist' ? filters : { ...filters, status },
  parse: (value) => closetSearchSchema.safeParse(value).data,
})

export const Route = createFileRoute('/')({
  validateSearch: closetSearchSchema,
  beforeLoad: ({ search, cause }) => {
    const restored = rememberFilters(search, cause)
    if (restored) throw redirect({ to: '/', search: restored, replace: true })
  },
  loader: ({ context }) => loadClosetData(context.queryClient),
  pendingComponent: ClosetSkeleton,
  component: ClosetPage,
})
