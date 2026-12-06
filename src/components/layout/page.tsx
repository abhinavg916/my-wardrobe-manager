import type { ReactNode } from 'react'
import type { LucideIcon } from '@/components/ui/icon'
import { cn } from '@/lib/utils'
import { TopBarActions } from './app-shell'

type PageProps = {
  title?: ReactNode
  subtitle?: ReactNode
  actions?: ReactNode
  leading?: ReactNode
  toolbar?: ReactNode
  children: ReactNode
  width?: 'default' | 'narrow' | 'full'
  bare?: boolean
}

const containerWidths = {
  narrow: 'max-w-3xl px-8',
  default: 'max-w-6xl px-8',
  full: 'max-w-none px-6',
} as const

const frame = 'flex min-h-0 flex-1 flex-col'
const scroller = 'min-h-0 flex-1 overflow-x-hidden overflow-y-auto'

export function Page({
  title,
  subtitle,
  actions,
  leading,
  toolbar,
  children,
  width = 'default',
  bare = false,
}: PageProps) {
  const container = cn('mx-auto w-full', containerWidths[width])
  if (bare) {
    const locked = Boolean(subtitle) || Boolean(toolbar)
    return (
      <div className={frame}>
        {actions && <TopBarActions>{actions}</TopBarActions>}
        {locked && (
          <div className={cn('shrink-0', Boolean(toolbar) && 'border-b')}>
            <div className={cn(container, 'flex flex-col gap-5 pt-6 pb-5')}>
              {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
              {toolbar}
            </div>
          </div>
        )}
        <main className={scroller}>
          <div className={cn(container, 'pt-8 pb-24')}>{children}</div>
        </main>
      </div>
    )
  }
  return (
    <div className={frame}>
      <header className="shrink-0 border-b bg-background">
        <div className={cn(container, 'flex h-16 items-center gap-3')}>
          {leading}
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-lg font-semibold tracking-tight">{title}</h1>
            {subtitle && <p className="truncate text-sm text-muted-foreground">{subtitle}</p>}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </div>
      </header>
      {toolbar && (
        <div className="shrink-0 border-b">
          <div className={cn(container, 'py-5')}>{toolbar}</div>
        </div>
      )}
      <main className={scroller}>
        <div className={cn(container, 'pt-10 pb-24')}>{children}</div>
      </main>
    </div>
  )
}

type EmptyStateProps = {
  icon: LucideIcon
  title: ReactNode
  description?: ReactNode
  action?: ReactNode
}

export function EmptyState({ icon: IconComponent, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center px-6 py-24 text-center">
      <div className="mb-4 flex size-10 items-center justify-center rounded-lg bg-muted text-foreground">
        <IconComponent className="size-5" />
      </div>
      <h2 className="text-lg font-medium tracking-tight">{title}</h2>
      {description && (
        <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">{description}</p>
      )}
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}
