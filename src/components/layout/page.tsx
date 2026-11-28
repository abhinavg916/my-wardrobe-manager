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
      <header className="sticky top-0 z-10 border-b border-line bg-canvas/90 backdrop-blur-md">
        <div className={cx(container, 'flex h-18 items-center gap-3')}>
          {leading}
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-[15px] font-medium tracking-[0.22em] uppercase">
              {title}
            </h1>
            {subtitle && <p className="mt-0.5 truncate text-xs text-fg-muted">{subtitle}</p>}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </div>
      </header>
      <main className={cx(container, 'pt-8 pb-16')}>{children}</main>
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
      <IconComponent size={30} strokeWidth={1.25} className="mb-6 text-fg" />
      <h2 className="text-[13px] font-medium tracking-[0.18em] uppercase">{title}</h2>
      {description && <p className="mt-2.5 max-w-sm text-sm text-fg-muted">{description}</p>}
      {action && <div className="mt-8">{action}</div>}
    </div>
  )
}
