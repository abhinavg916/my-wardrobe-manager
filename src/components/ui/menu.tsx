import { Menu as BaseMenu } from '@base-ui/react/menu'
import type { ComponentProps, ReactNode } from 'react'
import { cx } from '@/lib/cx'
import type { LucideIcon } from './icon'

export const Menu = BaseMenu.Root
export const MenuTrigger = BaseMenu.Trigger

export const popupSurfaceClass =
  'origin-(--transform-origin) border border-fg bg-elevated text-fg outline-none transition-opacity duration-100 ease-out data-starting-style:opacity-0 data-ending-style:opacity-0'

type MenuContentProps = {
  children: ReactNode
  align?: 'start' | 'center' | 'end'
  side?: 'top' | 'bottom' | 'left' | 'right'
}

export function MenuContent({ children, align = 'end', side = 'bottom' }: MenuContentProps) {
  return (
    <BaseMenu.Portal>
      <BaseMenu.Positioner sideOffset={6} align={align} side={side} className="outline-none">
        <BaseMenu.Popup className={cx(popupSurfaceClass, 'min-w-52 py-1.5')}>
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
        'label-caps flex cursor-pointer items-center gap-3 px-4 py-2.5 outline-none select-none data-disabled:opacity-40 data-highlighted:bg-surface-2',
        tone === 'danger' ? 'text-danger' : 'text-fg',
      )}
      {...props}
    >
      {IconComponent && (
        <IconComponent size={15} className={tone === 'danger' ? undefined : 'text-fg-muted'} />
      )}
      {children}
    </BaseMenu.Item>
  )
}

export function MenuSeparator() {
  return <BaseMenu.Separator className="my-1.5 h-px bg-line" />
}
