import { createFileRoute, redirect } from '@tanstack/react-router'
import { closetSearchSchema } from '@/features/closet/search'
import { todaySearchSchema } from '@/features/today/search'
import { TodayPage } from '@/features/today/today-page'
import { loadClosetData } from '@/common/closet-data'
import { feedbackQuery } from '@/lib/api/queries'

export const Route = createFileRoute('/')({
  validateSearch: todaySearchSchema,
  beforeLoad: ({ search }) => {
    if (search.status || search.open)
      throw redirect({
        to: '/closet',
        search: closetSearchSchema.parse({ status: search.status, open: search.open }),
        replace: true,
      })
  },
  loader: ({ context }) =>
    Promise.all([
      loadClosetData(context.queryClient),
      context.queryClient.ensureQueryData(feedbackQuery),
    ]),
  component: TodayPage,
})
