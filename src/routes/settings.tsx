import { createFileRoute } from '@tanstack/react-router'
import { ClosetSkeleton } from '@/features/items/closet-skeleton'
import { loadClosetData } from '@/features/items/use-closet-data'
import { SettingsPage, settingsSearchSchema } from '@/features/settings/settings-page'

export const Route = createFileRoute('/settings')({
  validateSearch: settingsSearchSchema,
  loader: ({ context }) => loadClosetData(context.queryClient),
  pendingComponent: ClosetSkeleton,
  component: SettingsPage,
})
