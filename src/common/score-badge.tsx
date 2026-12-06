import type { Score } from '#shared/scores/score.ts'
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog'
import { Progress, toneFill, toneText } from '@/components/ui/display'
import { cn } from '@/lib/utils'
import { scoreTone } from './tones'

export const formatScore = (value: number) => value.toFixed(1)

const judgedParts = (score: Score) =>
  score.parts.filter((part) => part.value !== undefined).sort((a, b) => b.weight - a.weight)

function ScoreBreakdown({ score, wide }: { score: Score; wide: boolean }) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <span
          className={cn(
            'text-4xl leading-none font-semibold tracking-tight tabular-nums',
            toneText[scoreTone(score.value)],
          )}
        >
          {formatScore(score.value)}
          <span className="text-lg text-muted-foreground"> / 10</span>
        </span>
        {score.cap && <p className="text-sm text-destructive">{score.cap.reason}</p>}
      </div>
      <ul className={cn('grid gap-y-3.5 border-t pt-5', wide && 'grid-cols-2 gap-x-10')}>
        {judgedParts(score).map((part) => {
          const value = (part.value ?? 0) * 10
          return (
            <li key={part.key} className="flex flex-col gap-1">
              <div className="grid grid-cols-[10rem_minmax(0,1fr)_2rem] items-center gap-3 text-sm">
                <span className="truncate">{part.label}</span>
                <Progress
                  value={value * 10}
                  color={toneFill[scoreTone(value)]}
                  aria-label={part.label}
                />
                <span className="text-right tabular-nums">{formatScore(value)}</span>
              </div>
              {part.note && <p className="text-xs text-muted-foreground">{part.note}</p>}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export function ScoreBadge({
  score,
  label,
  subject,
  size = 'sm',
  className,
}: {
  score: Score
  label: string
  subject?: string
  size?: 'sm' | 'lg'
  className?: string
}) {
  const wide = judgedParts(score).length > 10
  return (
    <Dialog>
      <DialogTrigger
        aria-label={`${label}: ${formatScore(score.value)} out of 10. Show the breakdown`}
        className={cn(
          'inline-flex items-baseline gap-0.5 whitespace-nowrap tabular-nums underline decoration-muted-foreground/40 decoration-dotted underline-offset-4 transition-colors hover:decoration-foreground',
          size === 'lg' ? 'text-2xl font-semibold tracking-tight' : 'text-sm font-medium',
          className,
        )}
      >
        <span className={toneText[scoreTone(score.value)]}>{formatScore(score.value)}</span>
        <span
          className={cn(
            'text-muted-foreground',
            size === 'lg' ? 'text-sm font-normal' : 'text-xs font-normal',
          )}
        >
          /10
        </span>
      </DialogTrigger>
      <DialogContent title={label} description={subject} size={wide ? 'xl' : 'md'}>
        <ScoreBreakdown score={score} wide={wide} />
      </DialogContent>
    </Dialog>
  )
}
