import type { ComponentProps } from 'react'
import { Button as ShadcnButton, buttonVariants } from '@/components/shadcn/button'
import { cn } from '@/lib/utils'
import type { AnimatedIcon, LucideIcon } from './icon'
import { useIconHover } from './icon'

export type ButtonVariant = 'primary' | 'secondary' | 'soft' | 'ghost' | 'danger'
export type ButtonSize = 'sm' | 'md' | 'lg'

const shadcnVariants = {
  primary: 'default',
  secondary: 'outline',
  soft: 'secondary',
  ghost: 'ghost',
  danger: 'destructive',
} as const

const borders: Record<ButtonVariant, string> = {
  primary: '',
  secondary: '',
  soft: 'border-border',
  ghost: 'border-border',
  danger: 'border-destructive/30',
}

const shadcnSizes = { sm: 'sm', md: 'default', lg: 'lg' } as const
const shadcnIconSizes = { sm: 'icon-sm', md: 'icon', lg: 'icon-lg' } as const

export function buttonClasses(variant: ButtonVariant = 'secondary', size: ButtonSize = 'md') {
  return cn(
    buttonVariants({ variant: shadcnVariants[variant], size: shadcnSizes[size] }),
    borders[variant],
  )
}

type BaseProps = Omit<ComponentProps<typeof ShadcnButton>, 'className' | 'variant' | 'size'> & {
  className?: string
}

type IconChoice = { icon?: LucideIcon; animatedIcon?: AnimatedIcon }

function chain<E>(handler: ((event: E) => void) | undefined, action: (() => void) | undefined) {
  return (event: E) => {
    action?.()
    handler?.(event)
  }
}

function useButtonIcon({ icon: StaticIcon, animatedIcon: Animated }: IconChoice) {
  const { iconRef, start, stop } = useIconHover()
  const node = Animated ? (
    <Animated ref={iconRef} size={16} className="flex" />
  ) : StaticIcon ? (
    <StaticIcon />
  ) : null
  return { node, start: Animated ? start : undefined, stop: Animated ? stop : undefined }
}

export type ButtonProps = BaseProps &
  IconChoice & {
    variant?: ButtonVariant
    size?: ButtonSize
  }

export function Button({
  variant = 'secondary',
  size = 'md',
  icon,
  animatedIcon,
  className,
  children,
  onMouseEnter,
  onMouseLeave,
  ...props
}: ButtonProps) {
  const { node, start, stop } = useButtonIcon({ icon, animatedIcon })
  return (
    <ShadcnButton
      variant={shadcnVariants[variant]}
      size={shadcnSizes[size]}
      className={cn(borders[variant], className)}
      onMouseEnter={chain(onMouseEnter, start)}
      onMouseLeave={chain(onMouseLeave, stop)}
      {...props}
    >
      {node}
      {children}
    </ShadcnButton>
  )
}

export type IconButtonProps = Omit<BaseProps, 'children'> &
  IconChoice & {
    label: string
    variant?: ButtonVariant
    size?: ButtonSize
  }

export function IconButton({
  icon,
  animatedIcon,
  label,
  variant = 'ghost',
  size = 'md',
  className,
  onMouseEnter,
  onMouseLeave,
  ...props
}: IconButtonProps) {
  const { node, start, stop } = useButtonIcon({ icon, animatedIcon })
  return (
    <ShadcnButton
      aria-label={label}
      variant={shadcnVariants[variant]}
      size={shadcnIconSizes[size]}
      className={cn(borders[variant], className)}
      onMouseEnter={chain(onMouseEnter, start)}
      onMouseLeave={chain(onMouseLeave, stop)}
      {...props}
    >
      {node}
    </ShadcnButton>
  )
}
