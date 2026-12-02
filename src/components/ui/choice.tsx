import { Checkbox as BaseCheckbox } from '@base-ui/react/checkbox'
import { Separator as BaseSeparator } from '@base-ui/react/separator'
import { Switch as BaseSwitch } from '@base-ui/react/switch'
import { Tabs as BaseTabs } from '@base-ui/react/tabs'
import { Toggle as BaseToggle } from '@base-ui/react/toggle'
import { ToggleGroup as BaseToggleGroup } from '@base-ui/react/toggle-group'
import { Check } from 'lucide-react'
import type { ComponentProps, ReactElement, ReactNode } from 'react'
import { cx } from '@/lib/cx'
import type { Option } from './option'
import { Tooltip } from './tooltip'

type CheckboxProps = Omit<ComponentProps<typeof BaseCheckbox.Root>, 'className' | 'children'> & {
  label?: ReactNode
}

export function Checkbox({ label, ...props }: CheckboxProps) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2.5 text-[13px] text-fg select-none">
      <BaseCheckbox.Root
        className="grid size-4 shrink-0 place-items-center border border-fg text-canvas transition-colors outline-offset-2 data-checked:bg-fg data-disabled:opacity-40"
        {...props}
      >
        <BaseCheckbox.Indicator className="flex data-unchecked:hidden">
          <Check size={12} strokeWidth={3} />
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
    <label className="inline-flex cursor-pointer items-center gap-3 text-[13px] text-fg select-none">
      <BaseSwitch.Root
        className="flex h-5 w-9 shrink-0 items-center border border-fg p-0.5 transition-colors outline-offset-2 data-checked:bg-fg data-disabled:opacity-40"
        {...props}
      >
        <BaseSwitch.Thumb className="size-3.5 bg-fg transition-[translate,background-color] duration-200 ease-out-soft data-checked:translate-x-4 data-checked:bg-canvas" />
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
  iconOnly?: boolean
  'aria-label'?: string
}

export function SegmentedControl<V extends string>({
  options,
  value,
  onValueChange,
  fullWidth = false,
  iconOnly = false,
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
      className={cx('gap-6 border-b border-line', fullWidth ? 'flex w-full' : 'inline-flex')}
    >
      {options.map((option) => (
        <BaseToggle
          key={option.value}
          value={option.value}
          aria-label={iconOnly ? option.label : undefined}
          title={iconOnly ? option.label : undefined}
          className={cx(
            'label-caps -mb-px inline-flex h-10 items-center justify-center gap-1.5 border-b border-transparent whitespace-nowrap text-fg-subtle transition-colors hover:text-fg data-pressed:border-fg data-pressed:text-fg',
            fullWidth && 'flex-1',
            iconOnly && 'min-w-6',
          )}
        >
          {iconOnly ? option.icon : <OptionLabel option={option} />}
        </BaseToggle>
      ))}
    </BaseToggleGroup>
  )
}

function OptionLabel<V extends string>({ option }: { option: Option<V> }) {
  return (
    <>
      {option.icon}
      {option.label}
      {option.count !== undefined && (
        <span className="tabular-nums opacity-55">{option.count}</span>
      )}
    </>
  )
}

function WithHint<V extends string>({
  option,
  children,
}: {
  option: Option<V>
  children: ReactElement<Record<string, unknown>>
}) {
  return option.hint ? <Tooltip content={option.hint}>{children}</Tooltip> : children
}

const chipClass =
  'label-caps inline-flex h-8 items-center gap-1.5 border border-line-strong px-3 whitespace-nowrap text-fg transition-colors select-none hover:border-fg data-pressed:border-fg data-pressed:bg-fg data-pressed:text-canvas data-disabled:opacity-40'

type ChipProps = Omit<ComponentProps<'button'>, 'type'> & {
  pressed?: boolean
  icon?: ReactNode
}

export function Chip({ pressed, icon, className, children, ...props }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      data-pressed={pressed ? '' : undefined}
      className={cx(chipClass, className)}
      {...props}
    >
      {icon}
      {children}
    </button>
  )
}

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
        <WithHint key={option.value} option={option}>
          <BaseToggle value={option.value} className={chipClass}>
            <OptionLabel option={option} />
          </BaseToggle>
        </WithHint>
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
        <WithHint key={option.value} option={option}>
          <BaseToggle value={option.value} className={chipClass}>
            <OptionLabel option={option} />
          </BaseToggle>
        </WithHint>
      ))}
    </BaseToggleGroup>
  )
}

export const Tabs = BaseTabs.Root

export function TabsList({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <BaseTabs.List className={cx('relative z-0 flex gap-6 border-b border-line', className)}>
      {children}
      <BaseTabs.Indicator className="absolute bottom-[-1px] left-0 h-px w-(--active-tab-width) translate-x-(--active-tab-left) bg-fg transition-[translate,width] duration-200 ease-out-soft" />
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
        'label-caps h-10 whitespace-nowrap text-fg-subtle transition-colors hover:text-fg data-active:text-fg',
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
