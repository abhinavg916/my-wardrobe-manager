import type { QueryClient } from '@tanstack/react-query'
import { createRootRouteWithContext, Outlet } from '@tanstack/react-router'
import { CircleAlert } from 'lucide-react'
import { MotionConfig } from 'motion/react'
import { AppShell } from '@/components/layout/app-shell'
import { EmptyState, Page } from '@/components/layout/page'
import { ToastProvider } from '@/components/ui/toast'
import { TooltipProvider } from '@/components/ui/tooltip'

export type RouterContext = { queryClient: QueryClient }

export const Route = createRootRouteWithContext<RouterContext>()({
  component: RootLayout,
  notFoundComponent: NotFound,
})

function RootLayout() {
  return (
    <MotionConfig reducedMotion="user">
      <ToastProvider>
        <TooltipProvider>
          <AppShell>
            <Outlet />
          </AppShell>
        </TooltipProvider>
      </ToastProvider>
    </MotionConfig>
  )
}

function NotFound() {
  return (
    <Page title="Not found">
      <EmptyState icon={CircleAlert} title="This page doesn't exist" />
    </Page>
  )
}
