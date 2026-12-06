import type { ComponentProps, ReactNode } from 'react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/shadcn/dropdown-menu'
import type { LucideIcon } from './icon'

export const Menu = DropdownMenu
export const MenuTrigger = DropdownMenuTrigger

type MenuContentProps = {
  children: ReactNode
  align?: 'start' | 'center' | 'end'
  side?: 'top' | 'bottom' | 'left' | 'right'
}

export function MenuContent({ children, align = 'end', side = 'bottom' }: MenuContentProps) {
  return (
    <DropdownMenuContent align={align} side={side} className="w-auto min-w-48">
      {children}
    </DropdownMenuContent>
  )
}

type MenuItemProps = Omit<ComponentProps<typeof DropdownMenuItem>, 'className' | 'variant'> & {
  icon?: LucideIcon
  tone?: 'default' | 'danger'
}

export function MenuItem({
  icon: IconComponent,
  tone = 'default',
  children,
  ...props
}: MenuItemProps) {
  return (
    <DropdownMenuItem
      variant={tone === 'danger' ? 'destructive' : 'default'}
      className="gap-2 px-2 py-1.5"
      {...props}
    >
      {IconComponent && (
        <IconComponent className={tone === 'danger' ? undefined : 'text-muted-foreground'} />
      )}
      {children}
    </DropdownMenuItem>
  )
}

export function MenuSeparator() {
  return <DropdownMenuSeparator />
}
