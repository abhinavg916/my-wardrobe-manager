import { Combobox as BaseCombobox } from '@base-ui/react/combobox'
import { Check, ChevronsUpDown, Plus, X } from 'lucide-react'
import type { Ref } from 'react'
import { useState } from 'react'
import { cx } from '@/lib/cx'
import { controlBaseClass, controlClass } from './field'
import { popupSurfaceClass } from './menu'
import type { Option } from './option'
import { listItemClass } from './select'

type ComboItem = Option & { create?: string }

const CREATE_VALUE = '__create__'

function withCreateItem(options: readonly ComboItem[], query: string, canCreate: boolean) {
  const text = query.trim()
  if (!canCreate || !text) return options
  const exists = options.some((option) => option.label.toLowerCase() === text.toLowerCase())
  return exists ? options : [...options, { value: CREATE_VALUE, label: text, create: text }]
}

const isSameItem = (a: ComboItem, b: ComboItem) => a.value === b.value

type ChangeDetails = { reason: string; cancel: () => void; allowPropagation: () => void }

function keepValueOnEscape(details: ChangeDetails) {
  if (details.reason !== 'escape-key') return false
  details.cancel()
  details.allowPropagation()
  return true
}

const iconButtonClass =
  'grid size-7 place-items-center rounded-lg text-fg-subtle transition-colors hover:bg-surface-2 hover:text-fg'

function ComboPopup({ emptyText }: { emptyText: string }) {
  return (
    <BaseCombobox.Portal>
      <BaseCombobox.Positioner sideOffset={6} collisionPadding={12} className="outline-none">
        <BaseCombobox.Popup
          className={cx(popupSurfaceClass, 'w-(--anchor-width) max-w-(--available-width)')}
        >
          <BaseCombobox.Empty className="px-3 py-2.5 text-sm text-fg-muted empty:p-0">
            {emptyText}
          </BaseCombobox.Empty>
          <BaseCombobox.List className="max-h-[min(20rem,var(--available-height))] scroll-py-1 overflow-y-auto p-1 data-empty:p-0">
            {(item: ComboItem) => (
              <BaseCombobox.Item key={item.value} value={item} className={listItemClass}>
                {item.create ? (
                  <>
                    <Plus size={16} className="text-accent-ink" />
                    <span className="flex-1 truncate">
                      Add <span className="font-medium">“{item.create}”</span>
                    </span>
                  </>
                ) : (
                  <>
                    {item.icon}
                    <span className="flex-1 truncate">{item.label}</span>
                    <BaseCombobox.ItemIndicator className="text-accent-ink">
                      <Check size={16} />
                    </BaseCombobox.ItemIndicator>
                  </>
                )}
              </BaseCombobox.Item>
            )}
          </BaseCombobox.List>
        </BaseCombobox.Popup>
      </BaseCombobox.Positioner>
    </BaseCombobox.Portal>
  )
}

type ComboboxProps = {
  options: readonly Option[]
  value: string | null
  onValueChange: (value: string | null) => void
  onCreate?: (text: string) => void
  placeholder?: string
  emptyText?: string
  id?: string
  ref?: Ref<HTMLInputElement>
  onBlur?: () => void
  disabled?: boolean
}

export function Combobox({
  options,
  value,
  onValueChange,
  onCreate,
  placeholder,
  emptyText = 'No matches',
  id,
  ref,
  onBlur,
  disabled,
}: ComboboxProps) {
  const [query, setQuery] = useState('')
  const selected = options.find((option) => option.value === value) ?? null
  const items = withCreateItem(options, query, Boolean(onCreate))

  return (
    <BaseCombobox.Root
      items={items}
      value={selected}
      onValueChange={(item: ComboItem | null, details: ChangeDetails) => {
        if (keepValueOnEscape(details)) return
        if (item?.create) onCreate?.(item.create)
        else onValueChange(item?.value ?? null)
      }}
      onInputValueChange={(text: string, details: ChangeDetails) => {
        if (!keepValueOnEscape(details)) setQuery(text)
      }}
      isItemEqualToValue={isSameItem}
      autoHighlight
      disabled={disabled}
    >
      <div className="relative">
        <BaseCombobox.Input
          ref={ref}
          id={id}
          onBlur={onBlur}
          placeholder={placeholder}
          className={cx(controlClass, 'pr-16')}
        />
        <div className="absolute inset-y-0 right-1.5 flex items-center">
          <BaseCombobox.Clear aria-label="Clear" className={iconButtonClass}>
            <X size={15} />
          </BaseCombobox.Clear>
          <BaseCombobox.Trigger aria-label="Show options" className={iconButtonClass}>
            <ChevronsUpDown size={16} />
          </BaseCombobox.Trigger>
        </div>
      </div>
      <ComboPopup emptyText={emptyText} />
    </BaseCombobox.Root>
  )
}

type MultiComboboxProps = {
  options: readonly Option[]
  value: readonly string[]
  onValueChange: (value: string[]) => void
  onCreate?: (text: string) => void
  placeholder?: string
  emptyText?: string
  id?: string
  ref?: Ref<HTMLInputElement>
  onBlur?: () => void
  disabled?: boolean
}

export function MultiCombobox({
  options,
  value,
  onValueChange,
  onCreate,
  placeholder,
  emptyText = 'No matches',
  id,
  ref,
  onBlur,
  disabled,
}: MultiComboboxProps) {
  const [query, setQuery] = useState('')
  const selected: ComboItem[] = value.map(
    (current) =>
      options.find((option) => option.value === current) ?? { value: current, label: current },
  )
  const items = withCreateItem(options, query, Boolean(onCreate))

  return (
    <BaseCombobox.Root
      multiple
      items={items}
      value={selected}
      onValueChange={(next: ComboItem[], details: ChangeDetails) => {
        if (keepValueOnEscape(details)) return
        const created = next.find((item) => item.create)
        if (created?.create) {
          onCreate?.(created.create)
          setQuery('')
          return
        }
        onValueChange(next.map((item) => item.value))
      }}
      inputValue={query}
      onInputValueChange={(text: string, details: ChangeDetails) => {
        if (!keepValueOnEscape(details)) setQuery(text)
      }}
      isItemEqualToValue={isSameItem}
      autoHighlight
      disabled={disabled}
    >
      <BaseCombobox.InputGroup
        className={cx(
          controlBaseClass,
          'flex min-h-10 flex-wrap items-center gap-1.5 px-2 py-1.5 focus-within:border-accent focus-within:ring-3 focus-within:ring-accent/15',
        )}
      >
        <BaseCombobox.Chips className="contents">
          {selected.map((item) => (
            <BaseCombobox.Chip
              key={item.value}
              aria-label={item.label}
              className="flex h-7 items-center gap-1 rounded-lg bg-surface-2 pr-1 pl-2.5 text-[13px] font-medium text-fg outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              {item.label}
              <BaseCombobox.ChipRemove
                aria-label={`Remove ${item.label}`}
                className="grid size-5 place-items-center rounded-md text-fg-subtle hover:bg-surface-3 hover:text-fg"
              >
                <X size={13} />
              </BaseCombobox.ChipRemove>
            </BaseCombobox.Chip>
          ))}
        </BaseCombobox.Chips>
        <BaseCombobox.Input
          ref={ref}
          id={id}
          onBlur={onBlur}
          placeholder={selected.length > 0 ? '' : placeholder}
          className="h-7 min-w-20 flex-1 bg-transparent px-1.5 text-sm text-fg outline-none placeholder:text-fg-subtle"
        />
      </BaseCombobox.InputGroup>
      <ComboPopup emptyText={emptyText} />
    </BaseCombobox.Root>
  )
}
