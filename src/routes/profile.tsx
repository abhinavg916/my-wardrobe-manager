import { createFileRoute } from '@tanstack/react-router'
import { ClosetSkeleton } from '@/features/closet/closet-skeleton'
import { ProfilePage } from '@/features/profile/profile-page'
import { profileSearchSchema } from '@/features/profile/search'
import { loadClosetData } from '@/common/closet-data'
import { profileQuery } from '@/lib/api/queries'

export const Route = createFileRoute('/profile')({
  validateSearch: profileSearchSchema,
  loader: ({ context }) =>
    Promise.all([
      loadClosetData(context.queryClient),
      context.queryClient.ensureQueryData(profileQuery),
    ]),
  pendingComponent: ClosetSkeleton,
  component: ProfilePage,
})
