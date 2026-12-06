import { Toggle as BaseToggle } from '@base-ui/react/toggle'
import { ToggleGroup as BaseToggleGroup } from '@base-ui/react/toggle-group'
import { Star } from 'lucide-react'
import { cn } from '@/lib/utils'

const STEPS = ['1', '2', '3', '4', '5'] as const

type RatingInputProps = {
  value: number | null
  onValueChange: (value: number | null) => void
  'aria-label'?: string
}

export function RatingInput({ value, onValueChange, 'aria-label': ariaLabel }: RatingInputProps) {
  return (
    <BaseToggleGroup
      aria-label={ariaLabel ?? 'Rating'}
      value={value ? [String(value)] : []}
      onValueChange={(next: string[]) => onValueChange(next[0] ? Number(next[0]) : null)}
      className="inline-flex"
    >
      {STEPS.map((step) => {
        const filled = value !== null && Number(step) <= value
        return (
          <BaseToggle
            key={step}
            value={step}
            aria-label={`${step} of 5`}
            className="grid size-8 place-items-center rounded-md text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <Star
              size={18}
              strokeWidth={1.5}
              className={cn(filled && 'fill-foreground text-foreground')}
            />
          </BaseToggle>
        )
      })}
    </BaseToggleGroup>
  )
}

export function Stars({ value, size = 12 }: { value: number | undefined; size?: number }) {
  if (!value) return null
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${value} of 5`}>
      {STEPS.map((step) => (
        <Star
          key={step}
          size={size}
          strokeWidth={1.5}
          className={
            Number(step) <= value ? 'fill-foreground text-foreground' : 'text-muted-foreground/60'
          }
        />
      ))}
    </span>
  )
}
