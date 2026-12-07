import { createFileRoute, redirect } from '@tanstack/react-router'
import { ClosetSkeleton } from '@/features/closet/closet-skeleton'
import { LaundryPage } from '@/features/laundry/laundry-page'
import type { LaundrySearch } from '@/features/laundry/search'
import { laundrySearchSchema } from '@/features/laundry/search'
import { loadClosetData } from '@/common/closet-data'
import { rememberSearch } from '@/lib/remembered-search'

const rememberMachine = rememberSearch<LaundrySearch>({
  scope: () => 'laundry',
  pick: ({ machine }) => ({ machine }),
  parse: (value) => laundrySearchSchema.safeParse(value).data,
})

export const Route = createFileRoute('/laundry')({
  validateSearch: laundrySearchSchema,
  beforeLoad: ({ search, cause }) => {
    const restored = rememberMachine(search, cause)
    if (restored) throw redirect({ to: '/laundry', search: restored, replace: true })
  },
  loader: ({ context }) => loadClosetData(context.queryClient),
  pendingComponent: ClosetSkeleton,
  component: LaundryPage,
})
