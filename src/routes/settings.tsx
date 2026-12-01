import { createFileRoute } from '@tanstack/react-router'
import { ClosetSkeleton } from '@/features/closet/closet-skeleton'
import { loadClosetData } from '@/common/closet-data'
import { SettingsPage, settingsSearchSchema } from '@/features/settings/settings-page'

export const Route = createFileRoute('/settings')({
  validateSearch: settingsSearchSchema,
  loader: ({ context }) => loadClosetData(context.queryClient),
  pendingComponent: ClosetSkeleton,
  component: SettingsPage,
})
