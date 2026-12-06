import { Field as BaseField } from '@base-ui/react/field'
import type { ChangeEvent, ComponentProps, ReactNode } from 'react'
import { Input as ShadcnInput } from '@/components/shadcn/input'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/shadcn/input-group'
import { Textarea as ShadcnTextarea } from '@/components/shadcn/textarea'
import { cn } from '@/lib/utils'
import type { LucideIcon } from './icon'

export const labelClass = 'text-sm leading-none font-medium text-foreground select-none'

export const controlBaseClass =
  'w-full min-w-0 rounded-lg border border-input bg-transparent text-sm text-foreground transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 data-invalid:border-destructive data-disabled:opacity-50 disabled:opacity-50 dark:bg-input/30 dark:aria-invalid:ring-destructive/40'

export const controlClass = cn(controlBaseClass, 'h-8 px-2.5 py-1')

type FieldProps = {
  label?: ReactNode
  description?: ReactNode
  error?: string
  invalid?: boolean
  touched?: boolean
  dirty?: boolean
  name?: string
  disabled?: boolean
  children: ReactNode
  className?: string
}

export function Field({
  label,
  description,
  error,
  invalid,
  touched,
  dirty,
  name,
  disabled,
  children,
  className,
}: FieldProps) {
  return (
    <BaseField.Root
      name={name}
      invalid={invalid ?? Boolean(error)}
      touched={touched}
      dirty={dirty}
      disabled={disabled}
      className={cn('flex min-w-0 flex-col gap-2', className)}
    >
      {label && <BaseField.Label className={labelClass}>{label}</BaseField.Label>}
      {children}
      {description && !error && (
        <BaseField.Description className="text-sm text-muted-foreground">
          {description}
        </BaseField.Description>
      )}
      <BaseField.Error match={Boolean(error)} className="text-sm text-destructive">
        {error}
      </BaseField.Error>
    </BaseField.Root>
  )
}

type InputProps = ComponentProps<typeof ShadcnInput> & {
  icon?: LucideIcon
  onValueChange?: (value: string) => void
}

export function Input({ icon: IconComponent, onValueChange, onChange, ...props }: InputProps) {
  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    onChange?.(event)
    onValueChange?.(event.target.value)
  }
  if (!IconComponent) return <ShadcnInput onChange={handleChange} {...props} />
  return (
    <InputGroup>
      <InputGroupInput onChange={handleChange} {...props} />
      <InputGroupAddon>
        <IconComponent />
      </InputGroupAddon>
    </InputGroup>
  )
}

type TextareaProps = Omit<ComponentProps<typeof BaseField.Control>, 'className' | 'render'> & {
  className?: string
  rows?: number
}

export function Textarea({ className, rows = 3, ...props }: TextareaProps) {
  return (
    <BaseField.Control render={<ShadcnTextarea rows={rows} />} className={className} {...props} />
  )
}

export function FormGrid({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('grid grid-cols-2 gap-x-4 gap-y-5', className)}>{children}</div>
}
