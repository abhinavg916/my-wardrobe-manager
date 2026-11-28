import { LoaderCircle } from 'lucide-react'
import type { HTMLAttributes, ReactNode } from 'react'
import { cx } from '@/lib/cx'
import type { LucideIcon } from './icon'

export type Tone = 'neutral' | 'accent' | 'success' | 'info' | 'warning' | 'danger'

const badgeTones: Record<Tone, string> = {
  neutral: 'bg-surface-2 text-fg-muted',
  accent: 'bg-accent-soft text-accent-ink',
  success: 'bg-success-soft text-success',
  info: 'bg-info-soft text-info',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-danger',
}

type BadgeProps = {
  tone?: Tone
  icon?: LucideIcon
  children: ReactNode
  className?: string
}

export function Badge({ tone = 'neutral', icon: IconComponent, children, className }: BadgeProps) {
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap',
        badgeTones[tone],
        className,
      )}
    >
      {IconComponent && <IconComponent size={13} />}
      {children}
    </span>
  )
}

type CardProps = HTMLAttributes<HTMLDivElement> & { padded?: boolean }

export function Card({ padded = true, className, ...props }: CardProps) {
  return (
    <div
      className={cx(
        'rounded-2xl border border-line bg-surface shadow-card',
        padded && 'p-5',
        className,
      )}
      {...props}
    />
  )
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cx('animate-pulse rounded-lg bg-surface-2', className)} />
  )
}

export function Spinner({ size = 18, className }: { size?: number; className?: string }) {
  return (
    <LoaderCircle
      size={size}
      role="status"
      aria-label="Loading"
      className={cx('animate-spin text-fg-subtle', className)}
    />
  )
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h2 className="text-sm font-semibold text-fg-muted">{children}</h2>
      {action}
    </div>
  )
}
