import { Checkbox as BaseCheckbox } from '@base-ui/react/checkbox'
import { Separator as BaseSeparator } from '@base-ui/react/separator'
import { Switch as BaseSwitch } from '@base-ui/react/switch'
import { Tabs as BaseTabs } from '@base-ui/react/tabs'
import { Toggle as BaseToggle } from '@base-ui/react/toggle'
import { ToggleGroup as BaseToggleGroup } from '@base-ui/react/toggle-group'
import { Check } from 'lucide-react'
import type { ComponentProps, ReactNode } from 'react'
import { cx } from '@/lib/cx'
import type { Option } from './option'

type CheckboxProps = Omit<ComponentProps<typeof BaseCheckbox.Root>, 'className' | 'children'> & {
  label?: ReactNode
}

export function Checkbox({ label, ...props }: CheckboxProps) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm text-fg select-none">
      <BaseCheckbox.Root
        className="grid size-5 shrink-0 place-items-center rounded-md border border-line-strong bg-surface text-accent-fg shadow-card transition-colors outline-offset-2 data-checked:border-accent data-checked:bg-accent data-disabled:opacity-50"
        {...props}
      >
        <BaseCheckbox.Indicator className="flex data-unchecked:hidden">
          <Check size={14} strokeWidth={3} />
        </BaseCheckbox.Indicator>
      </BaseCheckbox.Root>
      {label}
    </label>
  )
}

type SwitchProps = Omit<ComponentProps<typeof BaseSwitch.Root>, 'className' | 'children'> & {
  label?: ReactNode
}

export function Switch({ label, ...props }: SwitchProps) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-3 text-sm text-fg select-none">
      <BaseSwitch.Root
        className="flex h-6 w-10 shrink-0 items-center rounded-full bg-surface-3 p-0.5 transition-colors outline-offset-2 data-checked:bg-accent data-disabled:opacity-50"
        {...props}
      >
        <BaseSwitch.Thumb className="size-5 rounded-full bg-white shadow-card transition-[translate] duration-200 ease-out-soft data-checked:translate-x-4" />
      </BaseSwitch.Root>
      {label}
    </label>
  )
}

type SegmentedControlProps<V extends string> = {
  options: readonly Option<V>[]
  value: V
  onValueChange: (value: V) => void
  fullWidth?: boolean
  'aria-label'?: string
}

export function SegmentedControl<V extends string>({
  options,
  value,
  onValueChange,
  fullWidth = false,
  'aria-label': ariaLabel,
}: SegmentedControlProps<V>) {
  return (
    <BaseToggleGroup
      aria-label={ariaLabel}
      value={[value]}
      onValueChange={(next: V[]) => {
        const picked = next[0]
        if (picked) onValueChange(picked)
      }}
      className={cx('gap-1 rounded-xl bg-surface-2 p-1', fullWidth ? 'flex w-full' : 'inline-flex')}
    >
      {options.map((option) => (
        <BaseToggle
          key={option.value}
          value={option.value}
          className={cx(
            'inline-flex h-8 items-center justify-center gap-1.5 rounded-lg px-3 text-[13px] font-medium whitespace-nowrap text-fg-muted transition-[background-color,color,box-shadow] hover:text-fg data-pressed:bg-elevated data-pressed:text-fg data-pressed:shadow-card',
            fullWidth && 'flex-1',
          )}
        >
          {option.icon}
          {option.label}
        </BaseToggle>
      ))}
    </BaseToggleGroup>
  )
}

const chipClass =
  'inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 text-[13px] font-medium whitespace-nowrap text-fg-muted transition-colors select-none hover:border-line-strong hover:text-fg data-pressed:border-accent data-pressed:bg-accent-soft data-pressed:text-accent-ink data-disabled:opacity-50'

type ChipGroupProps<V extends string> = {
  options: readonly Option<V>[]
  'aria-label'?: string
  className?: string
}

export function ChipGroup<V extends string>({
  options,
  value,
  onValueChange,
  'aria-label': ariaLabel,
  className,
}: ChipGroupProps<V> & { value: readonly V[]; onValueChange: (value: V[]) => void }) {
  return (
    <BaseToggleGroup
      multiple
      aria-label={ariaLabel}
      value={value}
      onValueChange={(next: V[]) => onValueChange(next)}
      className={cx('flex flex-wrap gap-2', className)}
    >
      {options.map((option) => (
        <BaseToggle key={option.value} value={option.value} className={chipClass}>
          {option.icon}
          {option.label}
        </BaseToggle>
      ))}
    </BaseToggleGroup>
  )
}

export function ChoiceChips<V extends string>({
  options,
  value,
  onValueChange,
  'aria-label': ariaLabel,
  className,
}: ChipGroupProps<V> & { value: V | null; onValueChange: (value: V | null) => void }) {
  return (
    <BaseToggleGroup
      aria-label={ariaLabel}
      value={value === null ? [] : [value]}
      onValueChange={(next: V[]) => onValueChange(next[0] ?? null)}
      className={cx('flex flex-wrap gap-2', className)}
    >
      {options.map((option) => (
        <BaseToggle key={option.value} value={option.value} className={chipClass}>
          {option.icon}
          {option.label}
        </BaseToggle>
      ))}
    </BaseToggleGroup>
  )
}

export const Tabs = BaseTabs.Root

export function TabsList({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <BaseTabs.List className={cx('relative z-0 flex gap-1 border-b border-line', className)}>
      {children}
      <BaseTabs.Indicator className="absolute bottom-[-1px] left-0 h-0.5 w-(--active-tab-width) translate-x-(--active-tab-left) rounded-full bg-accent transition-[translate,width] duration-200 ease-out-soft" />
    </BaseTabs.List>
  )
}

export function Tab({
  className,
  ...props
}: Omit<ComponentProps<typeof BaseTabs.Tab>, 'className'> & { className?: string }) {
  return (
    <BaseTabs.Tab
      className={cx(
        'h-10 px-3 text-sm font-medium whitespace-nowrap text-fg-muted transition-colors outline-offset-[-2px] hover:text-fg data-active:text-fg',
        className,
      )}
      {...props}
    />
  )
}

export function TabsPanel({
  className,
  ...props
}: Omit<ComponentProps<typeof BaseTabs.Panel>, 'className'> & { className?: string }) {
  return <BaseTabs.Panel className={cx('pt-4 outline-none', className)} {...props} />
}

export function Separator({
  orientation = 'horizontal',
}: {
  orientation?: 'horizontal' | 'vertical'
}) {
  return (
    <BaseSeparator
      orientation={orientation}
      className="shrink-0 bg-line data-[orientation=horizontal]:h-px data-[orientation=horizontal]:w-full data-[orientation=vertical]:w-px data-[orientation=vertical]:self-stretch"
    />
  )
}
