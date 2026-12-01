import type { Score } from '#shared/scores/score.ts'
import { Tooltip } from '@/components/ui/tooltip'
import { cx } from '@/lib/cx'

export const formatScore = (value: number) => value.toFixed(1)

function ScoreBreakdown({ score, label }: { score: Score; label: string }) {
  const parts = score.parts
    .filter((part) => part.value !== undefined)
    .sort((a, b) => b.weight - a.weight)
  const wide = parts.length > 10
  return (
    <div className={cx('flex flex-col gap-3', wide ? 'w-[46rem]' : 'w-[24rem]')}>
      <header className="flex items-baseline justify-between border-b border-line pb-2">
        <span className="label-caps">{label}</span>
        <span className="text-sm tabular-nums">
          {formatScore(score.value)}
          <span className="text-fg-subtle"> / 10</span>
        </span>
      </header>
      {score.cap && <p className="text-xs text-danger">{score.cap.reason}</p>}
      <ul className={cx('grid gap-y-2', wide && 'grid-cols-2 gap-x-8')}>
        {parts.map((part) => {
          const value = (part.value ?? 0) * 10
          return (
            <li key={part.key} className="flex flex-col gap-1">
              <div className="grid grid-cols-[9rem_minmax(0,1fr)_2rem] items-center gap-3 text-xs">
                <span className="truncate">{part.label}</span>
                <span className="h-1 bg-surface-2">
                  <span className="block h-full bg-fg" style={{ width: `${value * 10}%` }} />
                </span>
                <span className="text-right tabular-nums">{formatScore(value)}</span>
              </div>
              {part.note && (
                <p className="truncate text-[11px] leading-4 text-fg-muted">{part.note}</p>
              )}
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
  size = 'sm',
  className,
}: {
  score: Score
  label: string
  size?: 'sm' | 'lg'
  className?: string
}) {
  return (
    <Tooltip panel side="bottom" content={<ScoreBreakdown score={score} label={label} />}>
      <span
        tabIndex={0}
        aria-label={`${label}: ${formatScore(score.value)} out of 10`}
        className={cx(
          'inline-flex items-baseline gap-0.5 whitespace-nowrap tabular-nums underline decoration-line-strong decoration-dotted underline-offset-4',
          size === 'lg' ? 'text-2xl font-light' : 'text-xs',
          className,
        )}
      >
        {formatScore(score.value)}
        <span className={cx('text-fg-subtle', size === 'lg' ? 'text-sm' : 'text-[10px]')}>/10</span>
      </span>
    </Tooltip>
  )
}
