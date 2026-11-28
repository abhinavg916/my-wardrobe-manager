import { Button as BaseButton } from '@base-ui/react/button'
import type { ComponentProps } from 'react'
import { cx } from '@/lib/cx'
import type { AnimatedIcon, LucideIcon } from './icon'
import { useIconHover } from './icon'

export type ButtonVariant = 'primary' | 'secondary' | 'soft' | 'ghost' | 'danger'
export type ButtonSize = 'sm' | 'md' | 'lg'

const base =
  'inline-flex shrink-0 select-none items-center justify-center gap-2 whitespace-nowrap rounded-xl font-medium outline-offset-2 transition-[background-color,color,border-color,scale] duration-150 active:scale-[0.97] data-disabled:pointer-events-none data-disabled:opacity-50'

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-accent text-accent-fg shadow-card hover:bg-accent-hover',
  secondary:
    'border border-line bg-surface text-fg shadow-card hover:border-line-strong hover:bg-surface-2 data-popup-open:bg-surface-2',
  soft: 'bg-accent-soft text-accent-ink hover:brightness-[0.97]',
  ghost:
    'text-fg-muted hover:bg-surface-2 hover:text-fg data-popup-open:bg-surface-2 data-popup-open:text-fg',
  danger: 'bg-danger text-danger-fg shadow-card hover:bg-danger-hover',
}

const sizes: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-[13px]',
  md: 'h-9 px-3.5 text-sm',
  lg: 'h-11 px-5 text-[15px]',
}

const iconOnlySizes: Record<ButtonSize, string> = {
  sm: 'size-8',
  md: 'size-9',
  lg: 'size-11',
}

const iconPixels: Record<ButtonSize, number> = { sm: 15, md: 16, lg: 18 }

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
  const { node, start, stop } = useButtonIcon({ icon, animatedIcon }, iconPixels[size] + 2)
  return (
    <BaseButton
      aria-label={label}
      className={cx(base, variants[variant], iconOnlySizes[size], className)}
      onMouseEnter={chain(onMouseEnter, start)}
      onMouseLeave={chain(onMouseLeave, stop)}
      {...props}
    >
      {node}
    </BaseButton>
  )
}
