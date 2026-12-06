import { NumberField as BaseNumberField } from '@base-ui/react/number-field'
import { Minus, Plus } from 'lucide-react'
import type { Ref } from 'react'
import { buttonVariants } from '@/components/shadcn/button'
import { cn } from '@/lib/utils'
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

const stepperClass = cn(
  buttonVariants({ variant: 'outline', size: 'icon' }),
  'border-input data-disabled:opacity-50',
)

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
      <BaseNumberField.Group className={cn('flex', className)}>
        {steppers && (
          <BaseNumberField.Decrement
            aria-label="Decrease"
            className={cn(stepperClass, 'rounded-r-none border-r-0')}
          >
            <Minus />
          </BaseNumberField.Decrement>
        )}
        <BaseNumberField.Input
          ref={ref}
          id={id}
          onBlur={onBlur}
          placeholder={placeholder}
          className={
            steppers
              ? cn(controlBaseClass, 'h-8 w-16 rounded-none text-center tabular-nums')
              : cn(controlClass, 'tabular-nums')
          }
        />
        {steppers && (
          <BaseNumberField.Increment
            aria-label="Increase"
            className={cn(stepperClass, 'rounded-l-none border-l-0')}
          >
            <Plus />
          </BaseNumberField.Increment>
        )}
      </BaseNumberField.Group>
    </BaseNumberField.Root>
  )
}
