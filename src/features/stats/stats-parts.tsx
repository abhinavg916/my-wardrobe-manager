import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import type { Item } from '#shared/model/schema.ts'
import type { WeekCount } from '#shared/stats/wear-stats.ts'
import { Card } from '@/components/ui/display'
import { Tooltip } from '@/components/ui/tooltip'
import { cx } from '@/lib/cx'
import { formatDate, formatShortDate } from '@/lib/format'
import { ItemVisual } from '../items/item-visual'
import type { ClosetData } from '../items/use-closet-data'

export function StatTile({
  label,
  value,
  hint,
}: {
  label: string
  value: ReactNode
  hint?: ReactNode
}) {
  return (
    <Card className="flex flex-col gap-1">
      <span className="label-caps text-fg-muted">{label}</span>
      <span className="text-[28px] leading-9 font-light tabular-nums">{value}</span>
      {hint && <span className="text-xs text-fg-subtle">{hint}</span>}
    </Card>
  )
}

export function Panel({
  title,
  aside,
  children,
  className,
}: {
  title: string
  aside?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <section className={cx('flex min-w-0 flex-col gap-4', className)}>
      <header className="flex items-baseline justify-between gap-3 border-b border-fg pb-2">
        <h2 className="label-caps">{title}</h2>
        {aside && <span className="text-xs text-fg-muted">{aside}</span>}
      </header>
      {children}
    </section>
  )
}

export function Quiet({ children }: { children: ReactNode }) {
  return <p className="py-2 text-sm text-fg-subtle">{children}</p>
}

const CHART_HEIGHT = 140

export function WeeklyChart({ weeks }: { weeks: readonly WeekCount[] }) {
  const max = 7
  return (
    <div className="flex flex-col gap-2">
      <div className="relative" style={{ height: CHART_HEIGHT }}>
        <div className="absolute inset-x-0 top-0 flex items-center gap-2">
          <span className="text-[10px] text-fg-subtle tabular-nums">7</span>
          <span className="h-px flex-1 bg-line" />
        </div>
        <div className="absolute inset-x-0 bottom-0 flex h-full items-end gap-2 border-b border-fg pl-5">
          {weeks.map((week) => {
            const isCurrent = week.weekStart === weeks[weeks.length - 1]?.weekStart
            return (
              <Tooltip
                key={week.weekStart}
                content={`Week of ${formatDate(week.weekStart)}: ${week.days} of 7 days logged`}
              >
                <button
                  type="button"
                  aria-label={`Week of ${formatDate(week.weekStart)}: ${week.days} days logged`}
                  className="group flex h-full flex-1 cursor-default items-end justify-center"
                >
                  <span
                    className={cx(
                      'block w-full max-w-7 transition-colors group-hover:bg-fg-muted',
                      isCurrent ? 'bg-fg' : 'bg-fg/80',
                    )}
                    style={{ height: `${(week.days / max) * 100}%` }}
                  />
                </button>
              </Tooltip>
            )
          })}
        </div>
      </div>
      <div className="flex gap-2 pl-5">
        {weeks.map((week, index) => (
          <span
            key={week.weekStart}
            className="flex-1 text-center text-[10px] text-fg-subtle tabular-nums"
          >
            {index === weeks.length - 1
              ? 'This week'
              : index % 2 === 0 && index < weeks.length - 2
                ? formatShortDate(week.weekStart)
                : ''}
          </span>
        ))}
      </div>
    </div>
  )
}

export type BarRow = {
  key: string
  label: ReactNode
  leading?: ReactNode
  value: number
  display?: ReactNode
}

export function BarList({ rows, max }: { rows: readonly BarRow[]; max?: number }) {
  const top = max ?? Math.max(1, ...rows.map((row) => row.value))
  return (
    <ul className="flex flex-col gap-2.5">
      {rows.map((row) => (
        <li key={row.key} className="grid grid-cols-[9rem_1fr_3.5rem] items-center gap-3">
          <span className="flex min-w-0 items-center gap-2 text-[13px]">
            {row.leading}
            <span className="truncate">{row.label}</span>
          </span>
          <span className="h-1.5 bg-surface-2">
            <span className="block h-full bg-fg" style={{ width: `${(row.value / top) * 100}%` }} />
          </span>
          <span className="text-right text-[13px] tabular-nums">{row.display ?? row.value}</span>
        </li>
      ))}
    </ul>
  )
}

export type RankedItem = { item: Item; value: ReactNode; hint?: ReactNode }

export function ItemRankList({
  entries,
  data,
}: {
  entries: readonly RankedItem[]
  data: ClosetData
}) {
  return (
    <ol className="flex flex-col divide-y divide-line">
      {entries.map(({ item, value, hint }) => {
        const brand = item.brandId ? data.lookups.brands.get(item.brandId)?.name : undefined
        return (
          <li key={item.id}>
            <Link
              to="/items/$itemId"
              params={{ itemId: item.id }}
              className="group flex items-center gap-3 py-2.5"
            >
              <ItemVisual
                item={item}
                showNoPhotoMark={false}
                className="aspect-[2/3] w-9 shrink-0"
              />
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="truncate text-[11px] leading-4 tracking-[0.06em] uppercase group-hover:underline">
                  {item.name}
                </span>
                <span className="truncate text-[11px] leading-4 text-fg-muted">
                  {hint ?? brand}
                </span>
              </span>
              <span className="shrink-0 text-right text-[13px] tabular-nums">{value}</span>
            </Link>
          </li>
        )
      })}
    </ol>
  )
}
