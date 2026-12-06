import { Popover as BasePopover } from '@base-ui/react/popover'
import type { ReactNode } from 'react'
import {
  Popover as ShadcnPopover,
  PopoverContent as ShadcnPopoverContent,
  PopoverHeader,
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
      className={cn('max-h-(--available-height) overflow-y-auto', widths[width])}
    >
      {title && (
        <PopoverHeader>
          <PopoverTitle>{title}</PopoverTitle>
        </PopoverHeader>
      )}
      {children}
    </ShadcnPopoverContent>
  )
}
