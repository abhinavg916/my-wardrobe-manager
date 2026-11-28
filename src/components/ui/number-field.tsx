import { NumberField as BaseNumberField } from '@base-ui/react/number-field'
import { Minus, Plus } from 'lucide-react'
import type { Ref } from 'react'
import { cx } from '@/lib/cx'
import { controlBaseClass, controlClass } from './field'

type NumberFieldProps = {
  value: number | null
  onValueChange: (value: number | null) => void
  min?: number
  max?: number
  step?: number
  format?: Intl.NumberFormatOptions
  locale?: string
  steppers?: boolean
  placeholder?: string
  name?: string
  id?: string
  ref?: Ref<HTMLInputElement>
  onBlur?: () => void
  disabled?: boolean
  className?: string
}

const stepperClass =
  'grid size-10 shrink-0 place-items-center border border-line bg-surface text-fg-muted shadow-card transition-colors select-none hover:bg-surface-2 hover:text-fg data-disabled:opacity-40'

export function NumberField({
  value,
  onValueChange,
  steppers = false,
  placeholder,
  id,
  ref,
  onBlur,
  className,
  ...rootProps
}: NumberFieldProps) {
  return (
    <BaseNumberField.Root
      value={value}
      onValueChange={(next: number | null) => onValueChange(next)}
      {...rootProps}
    >
      <BaseNumberField.Group className={cx('flex', className)}>
        {steppers && (
          <BaseNumberField.Decrement
            aria-label="Decrease"
            className={cx(stepperClass, 'rounded-l-xl border-r-0')}
          >
            <Minus size={16} />
          </BaseNumberField.Decrement>
        )}
        <BaseNumberField.Input
          ref={ref}
          id={id}
          onBlur={onBlur}
          placeholder={placeholder}
          className={
            steppers
              ? cx(controlBaseClass, 'h-10 w-16 rounded-none text-center tabular-nums shadow-none')
              : cx(controlClass, 'tabular-nums')
          }
        />
        {steppers && (
          <BaseNumberField.Increment
            aria-label="Increase"
            className={cx(stepperClass, 'rounded-r-xl border-l-0')}
          >
            <Plus size={16} />
          </BaseNumberField.Increment>
        )}
      </BaseNumberField.Group>
    </BaseNumberField.Root>
  )
}
