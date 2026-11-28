import { createFileRoute } from '@tanstack/react-router'
import { EmptyState, Page } from '@/components/layout/page'
import { Layers } from 'lucide-react'

export const Route = createFileRoute('/outfits/')({
  component: OutfitsPage,
})

function OutfitsPage() {
  return (
    <Page title="Outfits">
      <EmptyState
        icon={Layers}
        title="No outfits yet"
        description="Building outfits from your closet arrives in phase 4."
      />
    </Page>
  )
}
