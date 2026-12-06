import { LoaderCircle } from 'lucide-react'
import type { ReactNode } from 'react'
import { Badge as ShadcnBadge } from '@/components/shadcn/badge'
import { Skeleton as ShadcnSkeleton } from '@/components/shadcn/skeleton'
import { cn } from '@/lib/utils'
import type { LucideIcon } from './icon'

export type Tone = 'neutral' | 'accent' | 'outline' | 'success' | 'info' | 'warning' | 'danger'

const badgeVariants = {
  neutral: 'secondary',
  accent: 'default',
  outline: 'outline',
  success: 'outline',
  info: 'secondary',
  warning: 'outline',
  danger: 'destructive',
} as const

type BadgeProps = {
  tone?: Tone
  icon?: LucideIcon
  children: ReactNode
  className?: string
}

export function Badge({ tone = 'neutral', icon: IconComponent, children, className }: BadgeProps) {
  return (
    <ShadcnBadge variant={badgeVariants[tone]} className={className}>
      {IconComponent && <IconComponent />}
      {children}
    </ShadcnBadge>
  )
}

export { Alert, AlertAction, AlertDescription, AlertTitle } from '@/components/shadcn/alert'
export { Progress } from '@/components/shadcn/progress'

export {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/shadcn/card'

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
      <h2 className="font-heading text-base font-medium">{children}</h2>
      {action}
    </div>
  )
}
