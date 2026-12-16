import { ChevronDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/choice'
import type { Option } from '@/components/ui/option'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Tooltip } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'

type FacetFilterProps<V extends string> = {
  label: string
  options: readonly Option<V>[]
  value: readonly V[]
  onValueChange: (value: V[]) => void
  align?: 'start' | 'end'
}

export function FacetFilter<V extends string>({
  label,
  options,
  value,
  onValueChange,
  align = 'end',
}: FacetFilterProps<V>) {
  const selected = new Set<string>(value)
  const toggle = (id: V, checked: boolean) =>
    onValueChange(checked ? [...value, id] : value.filter((existing) => existing !== id))

  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button variant="ghost">
            {value.length > 0 ? `${label} · ${value.length}` : label}
            <ChevronDown size={14} />
          </Button>
        }
      />
      <PopoverContent width="sm" align={align}>
        {options.length === 0 ? (
          <p className="text-xs text-muted-foreground">Nothing to filter in this view.</p>
        ) : (
          <ul className="flex flex-col gap-2.5">
            {options.map((option) => (
              <li
                key={option.value}
                className={cn('flex items-center justify-between gap-3', option.nested && 'pl-6')}
              >
                <Checkbox
                  checked={selected.has(option.value)}
                  onCheckedChange={(checked) => toggle(option.value, checked)}
                  label={
                    option.hint ? (
                      <Tooltip content={option.hint} side="right">
                        <span className="inline-flex items-center gap-2">
                          {option.icon}
                          {option.label}
                        </span>
                      </Tooltip>
                    ) : (
                      <span className="inline-flex items-center gap-2">
                        {option.icon}
                        {option.label}
                      </span>
                    )
                  }
                />
                <span className="text-xs text-muted-foreground tabular-nums">{option.count}</span>
              </li>
            ))}
          </ul>
        )}
        {value.length > 0 && (
          <Button
            size="sm"
            variant="ghost"
            className="mt-3 -ml-2"
            onClick={() => onValueChange([])}
          >
            Clear {label.toLowerCase()}
          </Button>
        )}
      </PopoverContent>
    </Popover>
  )
}
