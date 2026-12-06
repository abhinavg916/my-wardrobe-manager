import type { ComponentProps, ReactElement, ReactNode } from 'react'
import { Checkbox as ShadcnCheckbox } from '@/components/shadcn/checkbox'
import { Separator as ShadcnSeparator } from '@/components/shadcn/separator'
import { Switch as ShadcnSwitch } from '@/components/shadcn/switch'
import {
  Tabs as ShadcnTabs,
  TabsContent,
  TabsList as ShadcnTabsList,
  TabsTrigger,
} from '@/components/shadcn/tabs'
import { toggleVariants } from '@/components/shadcn/toggle'
import { ToggleGroup, ToggleGroupItem } from '@/components/shadcn/toggle-group'
import { cn } from '@/lib/utils'
import type { Option } from './option'
import { Tooltip } from './tooltip'

type CheckboxProps = Omit<ComponentProps<typeof ShadcnCheckbox>, 'className' | 'children'> & {
  label?: ReactNode
}

export function Checkbox({ label, ...props }: CheckboxProps) {
  return (
    <label className="inline-flex items-center gap-2 text-sm text-foreground select-none">
      <ShadcnCheckbox {...props} />
      {label}
    </label>
  )
}

type SwitchProps = Omit<ComponentProps<typeof ShadcnSwitch>, 'className' | 'children'> & {
  label?: ReactNode
}

export function Switch({ label, ...props }: SwitchProps) {
  return (
    <label className="inline-flex items-center gap-2 text-sm text-foreground select-none">
      <ShadcnSwitch {...props} />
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
    <ToggleGroup
      aria-label={ariaLabel}
      spacing={0}
      value={[value]}
      onValueChange={(next: string[]) => {
        const picked = optionValues(options, next)[0]
        if (picked) onValueChange(picked)
      }}
      className={cn('h-8 rounded-lg bg-muted p-[3px]', fullWidth && 'w-full')}
    >
      {options.map((option) => (
        <ToggleGroupItem
          key={option.value}
          value={option.value}
          aria-label={iconOnly ? option.label : undefined}
          title={iconOnly ? option.label : undefined}
          className={cn(
            'h-full rounded-md border border-transparent px-2.5 text-foreground/60 hover:bg-transparent hover:text-foreground aria-pressed:bg-background aria-pressed:text-foreground aria-pressed:shadow-sm dark:text-muted-foreground dark:aria-pressed:border-input dark:aria-pressed:bg-input/30 dark:aria-pressed:text-foreground',
            'group-data-[spacing=0]/toggle-group:rounded-md group-data-[spacing=0]/toggle-group:px-2.5',
            fullWidth && 'flex-1',
            iconOnly && 'min-w-7 px-1.5',
          )}
        >
          {iconOnly ? option.icon : <OptionLabel option={option} />}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}

function optionValues<V extends string>(options: readonly Option<V>[], picked: string[]): V[] {
  return picked.filter((value): value is V => options.some((option) => option.value === value))
}

function OptionLabel<V extends string>({ option }: { option: Option<V> }) {
  return (
    <>
      {option.icon}
      {option.label}
      {option.count !== undefined && (
        <span className="tabular-nums opacity-60">{option.count}</span>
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

const pressedChipClass =
  'gap-1.5 border-border aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground aria-pressed:hover:bg-primary/85 dark:aria-pressed:border-primary'

const chipClass = cn(toggleVariants({ variant: 'outline', size: 'sm' }), pressedChipClass)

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
      className={cn(chipClass, className)}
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
    <ToggleGroup
      multiple
      variant="outline"
      size="sm"
      aria-label={ariaLabel}
      value={[...value]}
      onValueChange={(next: string[]) => onValueChange(optionValues(options, next))}
      className={cn('flex-wrap', className)}
    >
      {options.map((option) => (
        <WithHint key={option.value} option={option}>
          <ToggleGroupItem value={option.value} className={pressedChipClass}>
            <OptionLabel option={option} />
          </ToggleGroupItem>
        </WithHint>
      ))}
    </ToggleGroup>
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
    <ToggleGroup
      variant="outline"
      size="sm"
      aria-label={ariaLabel}
      value={value === null ? [] : [value]}
      onValueChange={(next: string[]) => onValueChange(optionValues(options, next)[0] ?? null)}
      className={cn('flex-wrap', className)}
    >
      {options.map((option) => (
        <WithHint key={option.value} option={option}>
          <ToggleGroupItem value={option.value} className={pressedChipClass}>
            <OptionLabel option={option} />
          </ToggleGroupItem>
        </WithHint>
      ))}
    </ToggleGroup>
  )
}

export const Tabs = ShadcnTabs

export function TabsList({ children, className }: { children: ReactNode; className?: string }) {
  return <ShadcnTabsList className={className}>{children}</ShadcnTabsList>
}

export function Tab({
  className,
  ...props
}: Omit<ComponentProps<typeof TabsTrigger>, 'className'> & { className?: string }) {
  return <TabsTrigger className={cn('px-2.5', className)} {...props} />
}

export function TabsPanel({
  className,
  ...props
}: Omit<ComponentProps<typeof TabsContent>, 'className'> & { className?: string }) {
  return <TabsContent className={cn('pt-2', className)} {...props} />
}

export function Separator({
  orientation = 'horizontal',
}: {
  orientation?: 'horizontal' | 'vertical'
}) {
  return <ShadcnSeparator orientation={orientation} />
}
