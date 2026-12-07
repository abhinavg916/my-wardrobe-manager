import type { ReactElement, ReactNode } from 'react'
import {
  HoverCard as ShadcnHoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from '@/components/shadcn/hover-card'

type HoverCardProps = {
  trigger: ReactElement<Record<string, unknown>>
  children: ReactNode
  open?: boolean
  onOpenChange?: (open: boolean) => void
  side?: 'top' | 'bottom' | 'left' | 'right'
  align?: 'start' | 'center' | 'end'
  width?: 'sm' | 'md'
}

const widths = { sm: 'w-64', md: 'w-80' }

export function HoverCard({
  trigger,
  children,
  open,
  onOpenChange,
  side = 'bottom',
  align = 'start',
  width = 'md',
}: HoverCardProps) {
  return (
    <ShadcnHoverCard open={open} onOpenChange={onOpenChange}>
      <HoverCardTrigger render={trigger} delay={250} closeDelay={100} />
      <HoverCardContent side={side} align={align} sideOffset={8} className={widths[width]}>
        {children}
      </HoverCardContent>
    </ShadcnHoverCard>
  )
}
