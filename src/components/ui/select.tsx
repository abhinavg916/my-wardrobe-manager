import { Select as BaseSelect } from '@base-ui/react/select'
import type { ReactNode, Ref } from 'react'
import {
  Select as ShadcnSelect,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/shadcn/select'
import { cn } from '@/lib/utils'
import { labelClass } from './field'
import type { Option } from './option'

type SelectProps<V extends string> = {
  options: readonly Option<V>[]
  value: V | null
  onValueChange: (value: V | null) => void
  placeholder?: string
  label?: ReactNode
  clearable?: boolean
  name?: string
  inputRef?: Ref<HTMLInputElement>
  onBlur?: () => void
  disabled?: boolean
  quiet?: boolean
  className?: string
}

type SelectItemData<V extends string> = {
  value: V | null
  label: string
  icon?: ReactNode
  group?: string
}

function groupItems<V extends string>(items: readonly SelectItemData<V>[]) {
  const groups: { label: string | undefined; items: SelectItemData<V>[] }[] = []
  for (const item of items) {
    const last = groups.at(-1)
    if (last && last.label === item.group) last.items.push(item)
    else groups.push({ label: item.group, items: [item] })
  }
  return groups
}

export function Select<V extends string>({
  options,
  value,
  onValueChange,
  placeholder = 'Select…',
  label,
  clearable = false,
  name,
  inputRef,
  onBlur,
  disabled,
  quiet = false,
  className,
}: SelectProps<V>) {
  const items: SelectItemData<V>[] = clearable
    ? [{ value: null, label: placeholder }, ...options]
    : [...options]

  const renderItem = (item: SelectItemData<V>) => (
    <SelectItem
      key={item.value ?? '__none__'}
      value={item.value}
      className={cn('py-1.5', item.value === null && 'text-muted-foreground')}
    >
      {item.icon}
      {item.label}
    </SelectItem>
  )

  return (
    <ShadcnSelect
      items={items}
      value={value}
      onValueChange={(next: V | null) => onValueChange(next)}
      name={name}
      inputRef={inputRef}
      disabled={disabled}
    >
      {label && <BaseSelect.Label className={labelClass}>{label}</BaseSelect.Label>}
      <SelectTrigger
        onBlur={onBlur}
        className={cn(
          'w-full',
          quiet && 'border-border font-medium hover:bg-muted dark:hover:bg-input/50',
          className,
        )}
      >
        <SelectValue className="truncate" placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent className="max-h-[min(22rem,var(--available-height))]">
        {groupItems(items).map((group, index) =>
          group.label ? (
            <SelectGroup key={`${group.label}-${index}`}>
              <SelectLabel>{group.label}</SelectLabel>
              {group.items.map(renderItem)}
            </SelectGroup>
          ) : (
            <SelectGroup key={`group-${index}`}>{group.items.map(renderItem)}</SelectGroup>
          ),
        )}
      </SelectContent>
    </ShadcnSelect>
  )
}
