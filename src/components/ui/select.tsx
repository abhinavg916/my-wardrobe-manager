import { Select as BaseSelect } from '@base-ui/react/select'
import { Check, ChevronsUpDown } from 'lucide-react'
import type { ReactNode, Ref } from 'react'
import { cx } from '@/lib/cx'
import { controlBaseClass, labelClass } from './field'
import { popupSurfaceClass } from './menu'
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

type SelectItem<V extends string> = {
  value: V | null
  label: string
  icon?: ReactNode
  group?: string
}

function groupItems<V extends string>(items: readonly SelectItem<V>[]) {
  const groups: { label: string | undefined; items: SelectItem<V>[] }[] = []
  for (const item of items) {
    const last = groups.at(-1)
    if (last && last.label === item.group) last.items.push(item)
    else groups.push({ label: item.group, items: [item] })
  }
  return groups
}

export const listItemClass =
  'flex cursor-default items-center gap-2.5 px-3 py-2 text-[13px] outline-none select-none data-disabled:opacity-40 data-highlighted:bg-surface-2'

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
  const items: SelectItem<V>[] = clearable
    ? [{ value: null, label: placeholder }, ...options]
    : [...options]

  const renderItem = (item: SelectItem<V>) => (
    <BaseSelect.Item
      key={item.value ?? '__none__'}
      value={item.value}
      className={cx(listItemClass, 'pr-2')}
    >
      {item.icon}
      <BaseSelect.ItemText
        className={cx('flex-1 truncate', item.value === null && 'text-fg-subtle')}
      >
        {item.label}
      </BaseSelect.ItemText>
      <BaseSelect.ItemIndicator className="text-fg">
        <Check size={16} />
      </BaseSelect.ItemIndicator>
    </BaseSelect.Item>
  )

  return (
    <BaseSelect.Root
      items={items}
      value={value}
      onValueChange={(next: V | null) => onValueChange(next)}
      name={name}
      inputRef={inputRef}
      disabled={disabled}
    >
      {label && <BaseSelect.Label className={labelClass}>{label}</BaseSelect.Label>}
      <BaseSelect.Trigger
        onBlur={onBlur}
        className={cx(
          quiet
            ? 'label-caps flex h-10 w-full cursor-default items-center justify-between gap-2 border border-line-strong px-3.5 text-left text-fg transition-colors outline-none select-none hover:border-fg data-popup-open:border-fg'
            : cx(
                controlBaseClass,
                'flex h-10 cursor-default items-center justify-between gap-2 px-3.5 text-left select-none data-popup-open:border-accent',
              ),
          className,
        )}
      >
        <BaseSelect.Value
          className="truncate data-placeholder:text-fg-subtle"
          placeholder={placeholder}
        />
        <BaseSelect.Icon className="shrink-0 text-fg-subtle">
          <ChevronsUpDown size={16} />
        </BaseSelect.Icon>
      </BaseSelect.Trigger>
      <BaseSelect.Portal>
        <BaseSelect.Positioner
          sideOffset={6}
          alignItemWithTrigger={false}
          collisionPadding={12}
          className="outline-none"
        >
          <BaseSelect.Popup className={cx(popupSurfaceClass, 'min-w-(--anchor-width)')}>
            <BaseSelect.List className="max-h-[min(22rem,var(--available-height))] scroll-py-1 overflow-y-auto p-1">
              {groupItems(items).map((group, index) =>
                group.label ? (
                  <BaseSelect.Group key={`${group.label}-${index}`} className="py-0.5">
                    <BaseSelect.GroupLabel className="label-caps px-3 pt-2.5 pb-1 text-fg-subtle">
                      {group.label}
                    </BaseSelect.GroupLabel>
                    {group.items.map(renderItem)}
                  </BaseSelect.Group>
                ) : (
                  group.items.map(renderItem)
                ),
              )}
            </BaseSelect.List>
          </BaseSelect.Popup>
        </BaseSelect.Positioner>
      </BaseSelect.Portal>
    </BaseSelect.Root>
  )
}
