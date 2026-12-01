import type { Score } from '#shared/scores/score.ts'
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog'
import { cx } from '@/lib/cx'

export const formatScore = (value: number) => value.toFixed(1)

const judgedParts = (score: Score) =>
  score.parts.filter((part) => part.value !== undefined).sort((a, b) => b.weight - a.weight)

function ScoreBreakdown({ score, wide }: { score: Score; wide: boolean }) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <span className="text-[40px] leading-none font-light tabular-nums">
          {formatScore(score.value)}
          <span className="text-lg text-fg-subtle"> / 10</span>
        </span>
        {score.cap && <p className="text-xs text-danger">{score.cap.reason}</p>}
      </div>
      <ul className={cx('grid gap-y-3 border-t border-line pt-5', wide && 'grid-cols-2 gap-x-10')}>
        {judgedParts(score).map((part) => {
          const value = (part.value ?? 0) * 10
          return (
            <li key={part.key} className="flex flex-col gap-1">
              <div className="grid grid-cols-[10rem_minmax(0,1fr)_2rem] items-center gap-3 text-xs">
                <span className="truncate">{part.label}</span>
                <span className="h-1 bg-surface-2">
                  <span className="block h-full bg-fg" style={{ width: `${value * 10}%` }} />
                </span>
                <span className="text-right tabular-nums">{formatScore(value)}</span>
              </div>
              {part.note && <p className="text-[11px] leading-4 text-fg-muted">{part.note}</p>}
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
        className={cx(
          'inline-flex items-baseline gap-0.5 whitespace-nowrap tabular-nums underline decoration-line-strong decoration-dotted underline-offset-4 transition-colors hover:decoration-fg',
          size === 'lg' ? 'text-2xl font-light' : 'text-xs',
          className,
        )}
      >
        {formatScore(score.value)}
        <span className={cx('text-fg-subtle', size === 'lg' ? 'text-sm' : 'text-[10px]')}>/10</span>
      </DialogTrigger>
      <DialogContent title={label} description={subject} size={wide ? 'xl' : 'md'}>
        <ScoreBreakdown score={score} wide={wide} />
      </DialogContent>
    </Dialog>
  )
}
