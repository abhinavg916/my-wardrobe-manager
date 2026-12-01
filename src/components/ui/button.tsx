import { Button as BaseButton } from '@base-ui/react/button'
import type { ComponentProps } from 'react'
import { cx } from '@/lib/cx'
import type { AnimatedIcon, LucideIcon } from './icon'
import { useIconHover } from './icon'

export type ButtonVariant = 'primary' | 'secondary' | 'soft' | 'ghost' | 'danger'
export type ButtonSize = 'sm' | 'md' | 'lg'

const base =
  'inline-flex shrink-0 select-none items-center justify-center gap-2 whitespace-nowrap outline-offset-2 transition-colors duration-150 data-disabled:pointer-events-none data-disabled:opacity-40'

const variants: Record<ButtonVariant, string> = {
  primary: 'border border-fg bg-fg text-canvas hover:border-accent-hover hover:bg-accent-hover',
  secondary:
    'border border-fg text-fg hover:bg-fg hover:text-canvas data-popup-open:bg-fg data-popup-open:text-canvas',
  soft: 'border border-line-strong bg-surface-2 text-fg hover:border-fg hover:bg-surface-3',
  ghost:
    'border border-line-strong text-fg hover:border-fg data-popup-open:border-fg data-popup-open:bg-surface-2',
  danger: 'border border-danger bg-danger text-danger-fg hover:bg-danger-hover',
}

const iconVariants: Record<ButtonVariant, string> = {
  ...variants,
  secondary:
    'border border-line-strong text-fg hover:border-fg data-popup-open:border-fg data-popup-open:bg-surface-2',
  ghost:
    'border border-line-strong text-fg hover:border-fg hover:bg-surface-2 data-popup-open:border-fg data-popup-open:bg-surface-2',
}

const sizes: Record<ButtonSize, string> = {
  sm: 'label-caps h-8 px-3.5',
  md: 'label-caps h-10 px-5',
  lg: 'label-caps h-12 px-7',
}

const iconOnlySizes: Record<ButtonSize, string> = {
  sm: 'size-8',
  md: 'size-10',
  lg: 'size-12',
}

const iconPixels: Record<ButtonSize, number> = { sm: 14, md: 15, lg: 17 }

export function buttonClasses(variant: ButtonVariant = 'secondary', size: ButtonSize = 'md') {
  return cx(base, variants[variant], sizes[size])
}

type BaseProps = Omit<ComponentProps<typeof BaseButton>, 'className'> & { className?: string }

type IconChoice = { icon?: LucideIcon; animatedIcon?: AnimatedIcon }

function chain<E>(handler: ((event: E) => void) | undefined, action: (() => void) | undefined) {
  return (event: E) => {
    action?.()
    handler?.(event)
  }
}

function useButtonIcon({ icon: StaticIcon, animatedIcon: Animated }: IconChoice, size: number) {
  const { iconRef, start, stop } = useIconHover()
  const node = Animated ? (
    <Animated ref={iconRef} size={size} className="flex" />
  ) : StaticIcon ? (
    <StaticIcon size={size} />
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
  const { node, start, stop } = useButtonIcon({ icon, animatedIcon }, iconPixels[size])
  return (
    <BaseButton
      className={cx(buttonClasses(variant, size), className)}
      onMouseEnter={chain(onMouseEnter, start)}
      onMouseLeave={chain(onMouseLeave, stop)}
      {...props}
    >
      {node}
      {children}
    </BaseButton>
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
  const { node, start, stop } = useButtonIcon({ icon, animatedIcon }, iconPixels[size] + 3)
  return (
    <BaseButton
      aria-label={label}
      className={cx(base, iconVariants[variant], iconOnlySizes[size], className)}
      onMouseEnter={chain(onMouseEnter, start)}
      onMouseLeave={chain(onMouseLeave, stop)}
      {...props}
    >
      {node}
    </BaseButton>
  )
}
