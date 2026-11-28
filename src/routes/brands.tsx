import { createFileRoute } from '@tanstack/react-router'
import { EmptyState, Page } from '@/components/layout/page'
import { Bookmark } from 'lucide-react'

export const Route = createFileRoute('/brands')({
  component: BrandsPage,
})

function BrandsPage() {
  return (
    <Page title="Brands">
      <EmptyState
        icon={Bookmark}
        title="No brands yet"
        description="Your brand guide, with what each brand is known for, arrives in phase 5."
      />
    </Page>
  )
}
