import { createFileRoute } from '@tanstack/react-router'
import { Page } from '@/components/layout/page'
import {
  BadgesSection,
  ButtonsSection,
  ControlsSection,
  FormSection,
  OverlaysSection,
  ToastsSection,
} from '@/features/kit/sections'

export const Route = createFileRoute('/kit')({
  component: KitPage,
})

function KitPage() {
  return (
    <Page title="UI kit" subtitle="Every wrapper in components/ui, in both themes">
      <div className="grid grid-cols-2 items-start gap-4">
        <div className="flex flex-col gap-4">
          <ButtonsSection />
          <OverlaysSection />
          <ToastsSection />
          <ControlsSection />
          <BadgesSection />
        </div>
        <FormSection />
      </div>
    </Page>
  )
}
