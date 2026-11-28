import { LoaderCircle } from 'lucide-react'
import type { HTMLAttributes, ReactNode } from 'react'
import { cx } from '@/lib/cx'
import type { LucideIcon } from './icon'

export type Tone = 'neutral' | 'accent' | 'success' | 'info' | 'warning' | 'danger'

const badgeTones: Record<Tone, string> = {
  neutral: 'bg-surface-2 text-fg-muted',
  accent: 'bg-fg text-canvas',
  success: 'text-fg ring-1 ring-fg ring-inset',
  info: 'bg-surface-3 text-fg',
  warning: 'text-fg-muted outline-1 -outline-offset-1 outline-fg-muted outline-dashed',
  danger: 'text-danger ring-1 ring-danger ring-inset',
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
        'inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] leading-4 font-medium tracking-[0.12em] whitespace-nowrap uppercase',
        badgeTones[tone],
        className,
      )}
    >
      {IconComponent && <IconComponent size={11} />}
      {children}
    </span>
  )
}

type CardProps = HTMLAttributes<HTMLDivElement> & { padded?: boolean }

export function Card({ padded = true, className, ...props }: CardProps) {
  return (
    <div className={cx('border border-line bg-surface', padded && 'p-5', className)} {...props} />
  )
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cx('animate-pulse bg-surface-2', className)} />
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
      <h2 className="label-caps text-fg-muted">{children}</h2>
      {action}
    </div>
  )
}
