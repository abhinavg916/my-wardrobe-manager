import type { Ref } from 'react'
import { addDays, toLocalIsoDate } from '#shared/calendar/dates.ts'
import { ChoiceChips } from '@/components/ui/choice'
import { Input } from '@/components/ui/field'

type WearDateInputProps = {
  value: string
  onValueChange: (value: string) => void
  onBlur?: () => void
  ref?: Ref<HTMLInputElement>
}

export function WearDateInput({ value, onValueChange, onBlur, ref }: WearDateInputProps) {
  const today = toLocalIsoDate()
  const shortcuts = [
    { value: today, label: 'Today' },
    { value: addDays(today, -1), label: 'Yesterday' },
  ]
  return (
    <div className="flex items-center gap-4">
      <div className="w-48">
        <Input
          ref={ref}
          type="date"
          max={today}
          required
          value={value}
          onValueChange={onValueChange}
          onBlur={onBlur}
        />
      </div>
      <ChoiceChips
        aria-label="Quick dates"
        options={shortcuts}
        value={shortcuts.some((shortcut) => shortcut.value === value) ? value : null}
        onValueChange={(next) => {
          if (next) onValueChange(next)
        }}
        className="flex-nowrap"
      />
    </div>
  )
}
