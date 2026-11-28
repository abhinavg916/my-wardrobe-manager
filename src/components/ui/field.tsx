import { Field as BaseField } from '@base-ui/react/field'
import { Input as BaseInput } from '@base-ui/react/input'
import { CircleAlert } from 'lucide-react'
import type { ComponentProps, ReactNode } from 'react'
import { cx } from '@/lib/cx'
import type { LucideIcon } from './icon'

export const labelClass = 'text-[13px] font-medium text-fg'

export const controlBaseClass =
  'w-full rounded-xl border border-line bg-surface text-sm text-fg shadow-card outline-none transition-[border-color,box-shadow] placeholder:text-fg-subtle hover:border-line-strong focus:border-accent focus:ring-3 focus:ring-accent/15 data-invalid:border-danger data-invalid:focus:ring-danger/15 data-disabled:opacity-50'

export const controlClass = cx(controlBaseClass, 'h-10 px-3.5')

type FieldProps = {
  label?: ReactNode
  description?: ReactNode
  error?: string
  invalid?: boolean
  touched?: boolean
  dirty?: boolean
  name?: string
  disabled?: boolean
  optional?: boolean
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
  optional,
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
      className={cx('flex min-w-0 flex-col gap-1.5', className)}
    >
      {label && (
        <BaseField.Label className={labelClass}>
          {label}
          {optional && <span className="ml-1.5 font-normal text-fg-subtle">Optional</span>}
        </BaseField.Label>
      )}
      {children}
      {description && !error && (
        <BaseField.Description className="text-xs text-fg-muted">
          {description}
        </BaseField.Description>
      )}
      <BaseField.Error
        match={Boolean(error)}
        className="flex items-center gap-1 text-xs font-medium text-danger"
      >
        <CircleAlert size={14} />
        {error}
      </BaseField.Error>
    </BaseField.Root>
  )
}

type InputProps = Omit<ComponentProps<typeof BaseInput>, 'className'> & {
  className?: string
  icon?: LucideIcon
}

export function Input({ icon: IconComponent, className, ...props }: InputProps) {
  if (!IconComponent) return <BaseInput className={cx(controlClass, className)} {...props} />
  return (
    <div className="relative">
      <IconComponent
        size={18}
        className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-fg-subtle"
      />
      <BaseInput className={cx(controlBaseClass, 'h-10 pr-3.5 pl-10', className)} {...props} />
    </div>
  )
}

type TextareaProps = Omit<ComponentProps<typeof BaseField.Control>, 'className' | 'render'> & {
  className?: string
  rows?: number
}

export function Textarea({ className, rows = 3, ...props }: TextareaProps) {
  return (
    <BaseField.Control
      render={<textarea rows={rows} />}
      className={cx(controlBaseClass, 'min-h-20 resize-y px-3.5 py-2.5 leading-relaxed', className)}
      {...props}
    />
  )
}

export function FormGrid({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx('grid grid-cols-2 gap-4', className)}>{children}</div>
}
