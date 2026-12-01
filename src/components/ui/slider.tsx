import { Slider as BaseSlider } from '@base-ui/react/slider'
import type { ReactNode } from 'react'
import { cx } from '@/lib/cx'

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
    <BaseSlider.Root<number>
      value={value}
      onValueChange={onValueChange}
      min={min}
      max={max}
      step={step}
      disabled={disabled}
      className={cx('flex flex-col gap-2 data-disabled:opacity-40', className)}
    >
      {label && (
        <div className="flex items-baseline justify-between gap-3 text-xs">
          <span className="label-caps text-fg-muted">{label}</span>
          <span className="tabular-nums">{text}</span>
        </div>
      )}
      <BaseSlider.Control className="flex h-5 w-full items-center">
        <BaseSlider.Track className="relative h-px w-full bg-line-strong">
          <BaseSlider.Indicator className="h-px bg-fg" />
          <BaseSlider.Thumb
            getAriaLabel={() => (typeof label === 'string' ? label : 'Value')}
            className="size-3 border border-fg bg-canvas outline-offset-2 focus-visible:outline-1 focus-visible:outline-fg data-dragging:bg-fg"
          />
        </BaseSlider.Track>
      </BaseSlider.Control>
    </BaseSlider.Root>
  )
}
