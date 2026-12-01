import { Tooltip as BaseTooltip } from '@base-ui/react/tooltip'
import type { ReactElement, ReactNode } from 'react'
import { cx } from '@/lib/cx'

export function TooltipProvider({ children }: { children: ReactNode }) {
  return (
    <BaseTooltip.Provider delay={500} closeDelay={0}>
      {children}
    </BaseTooltip.Provider>
  )
}

type TooltipProps = {
  content: ReactNode
  children: ReactElement<Record<string, unknown>>
  side?: 'top' | 'bottom' | 'left' | 'right'
  panel?: boolean
}

export function Tooltip({ content, children, side = 'top', panel = false }: TooltipProps) {
  return (
    <BaseTooltip.Root>
      <BaseTooltip.Trigger render={children} delay={panel ? 150 : undefined} />
      <BaseTooltip.Portal>
        <BaseTooltip.Positioner sideOffset={8} side={side} collisionPadding={12} className="z-50">
          <BaseTooltip.Popup
            className={cx(
              'origin-(--transform-origin) transition-[scale,opacity] duration-100 ease-out data-starting-style:scale-95 data-starting-style:opacity-0 data-ending-style:scale-95 data-ending-style:opacity-0 data-instant:transition-none',
              panel
                ? 'border border-fg bg-elevated p-4 text-fg'
                : 'bg-fg px-2 py-1 text-xs font-medium text-canvas',
            )}
          >
            {content}
          </BaseTooltip.Popup>
        </BaseTooltip.Positioner>
      </BaseTooltip.Portal>
    </BaseTooltip.Root>
  )
}
