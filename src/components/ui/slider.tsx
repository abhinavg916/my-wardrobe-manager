import type { ReactNode } from 'react'
import { Slider as ShadcnSlider } from '@/components/shadcn/slider'
import { cn } from '@/lib/utils'

type SliderProps = {
  value: number
  onValueChange: (value: number) => void
  min: number
  max: number
  step?: number
  label?: ReactNode
  format?: (value: number) => string
  disabled?: boolean
  className?: string
}

export function Slider({
  value,
  onValueChange,
  min,
  max,
  step = 1,
  label,
  format,
  disabled,
  className,
}: SliderProps) {
  const text = format ? format(value) : String(value)
  return (
    <div className={cn('flex flex-col gap-3', disabled && 'opacity-50', className)}>
      {label && (
        <div className="flex items-baseline justify-between gap-3 text-sm">
          <span className="font-medium">{label}</span>
          <span className="text-muted-foreground tabular-nums">{text}</span>
        </div>
      )}
      <ShadcnSlider
        value={[value]}
        onValueChange={(next: number | readonly number[]) => {
          const picked = typeof next === 'number' ? next : next[0]
          if (typeof picked === 'number') onValueChange(picked)
        }}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        thumbAlignment="edge"
        aria-label={typeof label === 'string' ? label : 'Value'}
      />
    </div>
  )
}
