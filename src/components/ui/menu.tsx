import { Menu as BaseMenu } from '@base-ui/react/menu'
import type { ComponentProps, ReactNode } from 'react'
import { cx } from '@/lib/cx'
import type { LucideIcon } from './icon'

export const Menu = BaseMenu.Root
export const MenuTrigger = BaseMenu.Trigger

export const popupSurfaceClass =
  'origin-(--transform-origin) rounded-xl border border-line bg-elevated text-fg shadow-popup outline-none transition-[scale,opacity] duration-100 ease-out data-starting-style:scale-[0.97] data-starting-style:opacity-0 data-ending-style:scale-[0.97] data-ending-style:opacity-0'

type MenuContentProps = {
  children: ReactNode
  align?: 'start' | 'center' | 'end'
  side?: 'top' | 'bottom' | 'left' | 'right'
}

export function MenuContent({ children, align = 'end', side = 'bottom' }: MenuContentProps) {
  return (
    <BaseMenu.Portal>
      <BaseMenu.Positioner sideOffset={6} align={align} side={side} className="outline-none">
        <BaseMenu.Popup className={cx(popupSurfaceClass, 'min-w-48 p-1')}>
          {children}
        </BaseMenu.Popup>
      </BaseMenu.Positioner>
    </BaseMenu.Portal>
  )
}

type MenuItemProps = Omit<ComponentProps<typeof BaseMenu.Item>, 'className'> & {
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
    <BaseMenu.Item
      className={cx(
        'flex cursor-default items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm outline-none select-none data-disabled:opacity-50 data-highlighted:bg-surface-2',
        tone === 'danger' ? 'text-danger' : 'text-fg',
      )}
      {...props}
    >
      {IconComponent && (
        <IconComponent size={18} className={tone === 'danger' ? undefined : 'text-fg-muted'} />
      )}
      {children}
    </BaseMenu.Item>
  )
}

export function MenuSeparator() {
  return <BaseMenu.Separator className="mx-1 my-1 h-px bg-line" />
}
