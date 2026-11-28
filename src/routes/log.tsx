import { createFileRoute } from '@tanstack/react-router'
import { EmptyState, Page } from '@/components/layout/page'
import { CalendarCheck } from 'lucide-react'

export const Route = createFileRoute('/log')({
  component: LogPage,
})

function LogPage() {
  return (
    <Page title="Wear log">
      <EmptyState
        icon={CalendarCheck}
        title="Nothing logged yet"
        description="Logging what you wore today arrives in phase 4."
      />
    </Page>
  )
}
