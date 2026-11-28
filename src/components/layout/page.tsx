import type { ReactNode } from 'react'
import type { LucideIcon } from '@/components/ui/icon'
import { cx } from '@/lib/cx'

type PageProps = {
  title: ReactNode
  subtitle?: ReactNode
  actions?: ReactNode
  leading?: ReactNode
  children: ReactNode
  width?: 'default' | 'narrow'
}

export function Page({
  title,
  subtitle,
  actions,
  leading,
  children,
  width = 'default',
}: PageProps) {
  const container = cx('mx-auto px-8', width === 'narrow' ? 'max-w-3xl' : 'max-w-6xl')
  return (
    <>
      <header className="sticky top-0 z-10 border-b border-line/70 bg-canvas/80 backdrop-blur-xl">
        <div className={cx(container, 'flex h-16 items-center gap-3')}>
          {leading}
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-xl font-semibold tracking-tight">{title}</h1>
            {subtitle && <p className="truncate text-sm text-fg-muted">{subtitle}</p>}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </div>
      </header>
      <main className={cx(container, 'pt-6 pb-12')}>{children}</main>
    </>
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
      <span className="mb-4 grid size-14 place-items-center rounded-2xl bg-accent-soft text-accent-ink">
        <IconComponent size={26} strokeWidth={1.75} />
      </span>
      <h2 className="text-base font-semibold">{title}</h2>
      {description && <p className="mt-1.5 max-w-sm text-sm text-fg-muted">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}
