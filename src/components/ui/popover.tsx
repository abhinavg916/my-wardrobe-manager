import { Popover as BasePopover } from '@base-ui/react/popover'
import type { ReactNode } from 'react'
import {
  Popover as ShadcnPopover,
  PopoverContent as ShadcnPopoverContent,
  PopoverTitle,
  PopoverTrigger as ShadcnPopoverTrigger,
} from '@/components/shadcn/popover'
import { cn } from '@/lib/utils'

export const Popover = ShadcnPopover
export const PopoverTrigger = ShadcnPopoverTrigger
export const PopoverClose = BasePopover.Close

type PopoverContentProps = {
  children: ReactNode
  title?: ReactNode
  align?: 'start' | 'center' | 'end'
  side?: 'top' | 'bottom' | 'left' | 'right'
  width?: 'auto' | 'sm' | 'md'
}

const widths = { auto: 'w-auto', sm: 'w-64', md: 'w-80' }

export function PopoverContent({
  children,
  title,
  align = 'start',
  side = 'bottom',
  width = 'auto',
}: PopoverContentProps) {
  return (
    <ShadcnPopoverContent
      align={align}
      side={side}
      sideOffset={6}
      className={cn(
        'max-h-(--available-height) max-w-[calc(100vw-1.5rem)] gap-3 overflow-y-auto p-3',
        widths[width],
      )}
    >
      {title && <PopoverTitle>{title}</PopoverTitle>}
      {children}
    </ShadcnPopoverContent>
  )
}
