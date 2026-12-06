import type { QueryClient } from '@tanstack/react-query'
import type { ErrorComponentProps } from '@tanstack/react-router'
import { createRootRouteWithContext, Outlet, useRouter } from '@tanstack/react-router'
import { CircleAlert, ServerCrash } from 'lucide-react'
import { MotionConfig } from 'motion/react'
import { AppShell } from '@/components/layout/app-shell'
import { EmptyState, Page } from '@/components/layout/page'
import { Button } from '@/components/ui/button'
import { ToastProvider } from '@/components/ui/toast'
import { TooltipProvider } from '@/components/ui/tooltip'
import { errorMessage } from '@/lib/api/client'
import { CommandMenu } from '@/common/command-menu'

export type RouterContext = { queryClient: QueryClient }

export const Route = createRootRouteWithContext<RouterContext>()({
  component: RootLayout,
  notFoundComponent: NotFound,
  errorComponent: RouteError,
})

function RootLayout() {
  return (
    <MotionConfig reducedMotion="user">
      <ToastProvider>
        <TooltipProvider>
          <AppShell search={<CommandMenu />}>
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

function RouteError({ error }: ErrorComponentProps) {
  const router = useRouter()
  return (
    <Page title="Something went wrong">
      <EmptyState
        icon={ServerCrash}
        title="Couldn't load this page"
        description={errorMessage(error)}
        action={
          <Button variant="primary" onClick={() => void router.invalidate()}>
            Try again
          </Button>
        }
      />
    </Page>
  )
}
