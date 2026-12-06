import type { ReactElement, ReactNode } from 'react'
import {
  Tooltip as ShadcnTooltip,
  TooltipContent,
  TooltipProvider as ShadcnTooltipProvider,
  TooltipTrigger,
} from '@/components/shadcn/tooltip'

export function TooltipProvider({ children }: { children: ReactNode }) {
  return (
    <ShadcnTooltipProvider delay={500} closeDelay={0}>
      {children}
    </ShadcnTooltipProvider>
  )
}

type TooltipProps = {
  content: ReactNode
  children: ReactElement<Record<string, unknown>>
  side?: 'top' | 'bottom' | 'left' | 'right'
}

export function Tooltip({ content, children, side = 'top' }: TooltipProps) {
  return (
    <ShadcnTooltip>
      <TooltipTrigger render={children} />
      <TooltipContent side={side} sideOffset={6}>
        {content}
      </TooltipContent>
    </ShadcnTooltip>
  )
}
