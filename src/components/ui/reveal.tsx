import { ChevronDown } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from './button'
import { cn } from '@/lib/utils'

export function Reveal({
  open,
  children,
  className,
}: {
  open: boolean
  children: ReactNode
  className?: string
}) {
  return (
    <div className={cn('t-acc', className)} data-open={open}>
      <div className="t-acc-panel">
        <div className="t-acc-panel-inner" inert={!open}>
          {children}
        </div>
      </div>
    </div>
  )
}

export function RevealToggle({
  open,
  onOpenChange,
  children,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  children: ReactNode
}) {
  return (
    <Button
      size="sm"
      variant="ghost"
      aria-expanded={open}
      className="t-acc-head"
      onClick={() => onOpenChange(!open)}
    >
      {children}
      <span className="t-acc-chevron">
        <ChevronDown />
      </span>
    </Button>
  )
}
