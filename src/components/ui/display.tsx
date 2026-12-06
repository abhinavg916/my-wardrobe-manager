import { LoaderCircle } from 'lucide-react'
import type { HTMLAttributes, ReactNode } from 'react'
import { Badge as ShadcnBadge } from '@/components/shadcn/badge'
import { Skeleton as ShadcnSkeleton } from '@/components/shadcn/skeleton'
import { cn } from '@/lib/utils'
import type { LucideIcon } from './icon'

export type Tone = 'neutral' | 'accent' | 'success' | 'info' | 'warning' | 'danger'

const badgeTones = {
  neutral: { variant: 'secondary', className: 'text-muted-foreground' },
  accent: { variant: 'default', className: '' },
  success: { variant: 'outline', className: '' },
  info: { variant: 'secondary', className: '' },
  warning: { variant: 'outline', className: 'border-dashed text-muted-foreground' },
  danger: { variant: 'destructive', className: '' },
} as const

type BadgeProps = {
  tone?: Tone
  icon?: LucideIcon
  children: ReactNode
  className?: string
}

export function Badge({ tone = 'neutral', icon: IconComponent, children, className }: BadgeProps) {
  const { variant, className: toneClass } = badgeTones[tone]
  return (
    <ShadcnBadge variant={variant} className={cn(toneClass, className)}>
      {IconComponent && <IconComponent />}
      {children}
    </ShadcnBadge>
  )
}

type CardProps = HTMLAttributes<HTMLDivElement> & { padded?: boolean }

export function Card({ padded = true, className, ...props }: CardProps) {
  return (
    <div
      className={cn(
        'rounded-xl bg-card text-card-foreground ring-1 ring-foreground/10',
        padded && 'p-4',
        className,
      )}
      {...props}
    />
  )
}

export function Skeleton({ className }: { className?: string }) {
  return <ShadcnSkeleton aria-hidden="true" className={className} />
}

export function Spinner({ size = 18, className }: { size?: number; className?: string }) {
  return (
    <LoaderCircle
      size={size}
      role="status"
      aria-label="Loading"
      className={cn('animate-spin text-muted-foreground', className)}
    />
  )
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h2 className="text-sm font-medium text-muted-foreground">{children}</h2>
      {action}
    </div>
  )
}
