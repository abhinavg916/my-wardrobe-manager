import { createFileRoute } from '@tanstack/react-router'
import { EmptyState, Page } from '@/components/layout/page'
import { Settings } from 'lucide-react'

export const Route = createFileRoute('/settings')({
  component: SettingsPage,
})

function SettingsPage() {
  return (
    <Page title="Settings">
      <EmptyState
        icon={Settings}
        title="Settings"
        description="Managing categories and occasions arrives in phase 5."
      />
    </Page>
  )
}
