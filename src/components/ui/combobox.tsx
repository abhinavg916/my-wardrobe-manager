import { Plus } from 'lucide-react'
import type { Ref } from 'react'
import { useState } from 'react'
import {
  Combobox as ShadcnCombobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  useComboboxAnchor,
} from '@/components/shadcn/combobox'
import type { Option } from './option'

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

function ComboPopup({
  emptyText,
  anchor,
}: {
  emptyText: string
  anchor?: ReturnType<typeof useComboboxAnchor>
}) {
  return (
    <ComboboxContent anchor={anchor}>
      <ComboboxEmpty>{emptyText}</ComboboxEmpty>
      <ComboboxList>
        {(item: ComboItem) => (
          <ComboboxItem key={item.value} value={item}>
            {item.create ? (
              <>
                <Plus />
                <span className="flex-1 truncate">
                  Add <span className="font-medium">“{item.create}”</span>
                </span>
              </>
            ) : (
              <>
                {item.icon}
                <span className="flex-1 truncate">{item.label}</span>
              </>
            )}
          </ComboboxItem>
        )}
      </ComboboxList>
    </ComboboxContent>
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
    <ShadcnCombobox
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
      <ComboboxInput
        ref={ref}
        id={id}
        onBlur={onBlur}
        placeholder={placeholder}
        disabled={disabled}
        showClear={selected !== null}
        className="w-full"
      />
      <ComboPopup emptyText={emptyText} />
    </ShadcnCombobox>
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
  const anchor = useComboboxAnchor()
  const selected: ComboItem[] = value.map(
    (current) =>
      options.find((option) => option.value === current) ?? { value: current, label: current },
  )
  const items = withCreateItem(options, query, Boolean(onCreate))

  return (
    <ShadcnCombobox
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
      <ComboboxChips ref={anchor} className="w-full">
        {selected.map((item) => (
          <ComboboxChip key={item.value} aria-label={item.label}>
            {item.label}
          </ComboboxChip>
        ))}
        <ComboboxChipsInput
          ref={ref}
          id={id}
          onBlur={onBlur}
          placeholder={selected.length > 0 ? '' : placeholder}
          className="h-6 bg-transparent placeholder:text-muted-foreground"
        />
      </ComboboxChips>
      <ComboPopup emptyText={emptyText} anchor={anchor} />
    </ShadcnCombobox>
  )
}
