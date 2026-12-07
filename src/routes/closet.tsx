import { createFileRoute, redirect } from '@tanstack/react-router'
import { ClosetPage } from '@/features/closet/closet-page'
import { ClosetSkeleton } from '@/features/closet/closet-skeleton'
import type { ClosetSearch } from '@/features/closet/search'
import { closetSearchSchema } from '@/features/closet/search'
import { loadClosetData } from '@/common/closet-data'
import { rememberSearch } from '@/lib/remembered-search'

const rememberFilters = rememberSearch<ClosetSearch>({
  scope: (search) => (search.status === 'wishlist' ? 'wishlist-filters' : 'closet-filters'),
  pick: ({ q: _q, open: _open, status, ...filters }) =>
    status === 'wishlist' ? filters : { ...filters, status },
  parse: (value) => closetSearchSchema.safeParse(value).data,
})

export const Route = createFileRoute('/closet')({
  validateSearch: closetSearchSchema,
  beforeLoad: ({ search, cause }) => {
    const restored = rememberFilters(search, cause)
    if (restored) throw redirect({ to: '/closet', search: restored, replace: true })
  },
  loader: ({ context }) => loadClosetData(context.queryClient),
  pendingComponent: ClosetSkeleton,
  component: ClosetPage,
})
