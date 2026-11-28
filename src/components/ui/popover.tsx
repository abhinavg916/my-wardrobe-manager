import { Popover as BasePopover } from '@base-ui/react/popover'
import type { ReactNode } from 'react'
import { cx } from '@/lib/cx'
import { popupSurfaceClass } from './menu'

export const Popover = BasePopover.Root
export const PopoverTrigger = BasePopover.Trigger
export const PopoverClose = BasePopover.Close

type PopoverContentProps = {
  children: ReactNode
  title?: ReactNode
  align?: 'start' | 'center' | 'end'
  side?: 'top' | 'bottom' | 'left' | 'right'
  width?: 'auto' | 'sm' | 'md'
}

const widths = { auto: '', sm: 'w-64', md: 'w-80' }

export function PopoverContent({
  children,
  title,
  align = 'start',
  side = 'bottom',
  width = 'auto',
}: PopoverContentProps) {
  return (
    <BasePopover.Portal>
      <BasePopover.Positioner sideOffset={8} align={align} side={side} collisionPadding={12}>
        <BasePopover.Popup
          className={cx(
            popupSurfaceClass,
            'max-h-(--available-height) max-w-[calc(100vw-1.5rem)] overflow-y-auto p-4',
            widths[width],
          )}
        >
          {title && (
            <BasePopover.Title className="mb-3 text-sm font-semibold">{title}</BasePopover.Title>
          )}
          {children}
        </BasePopover.Popup>
      </BasePopover.Positioner>
    </BasePopover.Portal>
  )
}
