import type { ReactNode } from 'react'
import type { LucideIcon } from '@/components/ui/icon'
import { cx } from '@/lib/cx'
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
  const container = cx('mx-auto w-full', containerWidths[width])
  if (bare) {
    const locked = Boolean(subtitle) || Boolean(toolbar)
    return (
      <div className={frame}>
        {actions && <TopBarActions>{actions}</TopBarActions>}
        {locked && (
          <div className={cx('shrink-0', Boolean(toolbar) && 'border-b border-line')}>
            <div className={cx(container, 'flex flex-col gap-6 pt-8 pb-6')}>
              {subtitle && <p className="text-xs text-fg-muted">{subtitle}</p>}
              {toolbar}
            </div>
          </div>
        )}
        <main className={scroller}>
          <div className={cx(container, 'pt-8 pb-24')}>{children}</div>
        </main>
      </div>
    )
  }
  return (
    <div className={frame}>
      <header className="shrink-0 border-b border-line bg-canvas">
        <div className={cx(container, 'flex h-16 items-center gap-3')}>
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
      {toolbar && (
        <div className="shrink-0 border-b border-line">
          <div className={cx(container, 'py-5')}>{toolbar}</div>
        </div>
      )}
      <main className={scroller}>
        <div className={cx(container, 'pt-10 pb-24')}>{children}</div>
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
      <IconComponent size={30} strokeWidth={1.25} className="mb-6 text-fg" />
      <h2 className="text-[13px] font-medium tracking-[0.18em] uppercase">{title}</h2>
      {description && <p className="mt-2.5 max-w-sm text-sm text-fg-muted">{description}</p>}
      {action && <div className="mt-8">{action}</div>}
    </div>
  )
}
