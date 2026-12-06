import { Progress as ProgressPrimitive } from '@base-ui/react/progress'
import { LoaderCircle } from 'lucide-react'
import type { ReactNode } from 'react'
import { Badge as ShadcnBadge } from '@/components/shadcn/badge'
import { ProgressIndicator, ProgressTrack } from '@/components/shadcn/progress'
import { Skeleton as ShadcnSkeleton } from '@/components/shadcn/skeleton'
import { cn } from '@/lib/utils'
import type { LucideIcon } from './icon'

export type Tone =
  | 'neutral'
  | 'accent'
  | 'outline'
  | 'success'
  | 'info'
  | 'warning'
  | 'serious'
  | 'violet'
  | 'danger'

const badgeVariants = {
  neutral: 'secondary',
  accent: 'default',
  outline: 'outline',
  success: 'secondary',
  info: 'secondary',
  warning: 'secondary',
  serious: 'secondary',
  violet: 'secondary',
  danger: 'destructive',
} as const

const toneTints: Partial<Record<Tone, string>> = {
  success: 'bg-success/10 text-success dark:bg-success/15',
  info: 'bg-info/10 text-info dark:bg-info/15',
  warning: 'bg-warning/10 text-warning dark:bg-warning/15',
  serious: 'bg-serious/10 text-serious dark:bg-serious/15',
  violet: 'bg-violet/10 text-violet dark:bg-violet/15',
}

export const toneText: Partial<Record<Tone, string>> = {
  success: 'text-success',
  info: 'text-info',
  warning: 'text-warning',
  serious: 'text-serious',
  violet: 'text-violet',
}

export const toneFill: Partial<Record<Tone, string>> = {
  success: 'var(--success)',
  info: 'var(--info)',
  warning: 'var(--warning)',
  serious: 'var(--serious)',
  violet: 'var(--violet)',
}

type BadgeProps = {
  tone?: Tone
  icon?: LucideIcon
  overlay?: boolean
  children: ReactNode
  className?: string
}

export function Badge({
  tone = 'neutral',
  icon: IconComponent,
  overlay = false,
  children,
  className,
}: BadgeProps) {
  const badge = (
    <ShadcnBadge
      variant={badgeVariants[tone]}
      className={cn(toneTints[tone], !overlay && className)}
    >
      {IconComponent && <IconComponent />}
      {children}
    </ShadcnBadge>
  )
  if (!overlay) return badge
  return (
    <span className={cn('absolute top-2 left-2 flex rounded-4xl bg-background', className)}>
      {badge}
    </span>
  )
}

export { Alert, AlertAction, AlertDescription, AlertTitle } from '@/components/shadcn/alert'
export function Progress({
  value,
  color,
  outlined = false,
  className,
  'aria-label': ariaLabel,
}: {
  value: number
  color?: string
  outlined?: boolean
  className?: string
  'aria-label': string
}) {
  return (
    <ProgressPrimitive.Root
      value={Math.max(0, Math.min(100, value))}
      aria-label={ariaLabel}
      data-slot="progress"
      className={cn('flex flex-wrap gap-3', className)}
    >
      <ProgressTrack>
        <ProgressIndicator
          style={{
            background: color,
            boxShadow: outlined
              ? 'inset 0 0 0 1px color-mix(in oklab, var(--foreground) 30%, transparent)'
              : undefined,
          }}
        />
      </ProgressTrack>
    </ProgressPrimitive.Root>
  )
}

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
