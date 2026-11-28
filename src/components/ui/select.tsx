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
  className?: string
}

type SelectItem<V extends string> = { value: V | null; label: string; icon?: ReactNode }

export const listItemClass =
  'flex cursor-default items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm outline-none select-none data-disabled:opacity-50 data-highlighted:bg-surface-2'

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
  className,
}: SelectProps<V>) {
  const items: SelectItem<V>[] = clearable
    ? [{ value: null, label: placeholder }, ...options]
    : [...options]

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
          controlBaseClass,
          'flex h-10 cursor-default items-center justify-between gap-2 px-3.5 text-left select-none data-popup-open:border-accent',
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
              {items.map((item) => (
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
                  <BaseSelect.ItemIndicator className="text-accent-ink">
                    <Check size={16} />
                  </BaseSelect.ItemIndicator>
                </BaseSelect.Item>
              ))}
            </BaseSelect.List>
          </BaseSelect.Popup>
        </BaseSelect.Positioner>
      </BaseSelect.Portal>
    </BaseSelect.Root>
  )
}
