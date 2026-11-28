import { createFileRoute } from '@tanstack/react-router'
import { EmptyState, Page } from '@/components/layout/page'
import { ChartColumnIncreasing } from 'lucide-react'

export const Route = createFileRoute('/stats')({
  component: StatsPage,
})

function StatsPage() {
  return (
    <Page title="Stats">
      <EmptyState
        icon={ChartColumnIncreasing}
        title="No stats yet"
        description="Most and least worn, cost per wear and forgotten items arrive in phase 5."
      />
    </Page>
  )
}
