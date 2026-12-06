import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import type { Item } from '#shared/model/schema.ts'
import { cn } from '@/lib/utils'
import { ItemVisual } from '@/common/item-visual'
import type { ClosetData } from '@/common/closet-data'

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
    <div className="flex flex-col gap-1">
      <span className="text-sm font-medium text-muted-foreground">{label}</span>
      <span className="text-[28px] leading-9 font-light tabular-nums">{value}</span>
      {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
    </div>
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
    <section className={cn('flex min-w-0 flex-col gap-4', className)}>
      <header className="flex items-baseline justify-between gap-3 border-b border-foreground pb-2">
        <h2 className="font-heading text-base font-medium">{title}</h2>
        {aside && <span className="text-xs text-muted-foreground">{aside}</span>}
      </header>
      {children}
    </section>
  )
}

export function Quiet({ children }: { children: ReactNode }) {
  return <p className="py-2 text-sm text-muted-foreground">{children}</p>
}

export type BarRow = {
  key: string
  label: ReactNode
  leading?: ReactNode
  value: number
  display?: ReactNode
}

export function BarList({
  rows,
  max,
  limit,
}: {
  rows: readonly BarRow[]
  max?: number
  limit?: number
}) {
  const [showAll, setShowAll] = useState(false)
  const top = max ?? Math.max(1, ...rows.map((row) => row.value))
  const shown = limit && !showAll ? rows.slice(0, limit) : rows
  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col gap-2.5">
        {shown.map((row) => (
          <li key={row.key} className="grid grid-cols-[9rem_1fr_3.5rem] items-center gap-3">
            <span className="flex min-w-0 items-center gap-2 text-[13px]">
              {row.leading}
              <span className="truncate">{row.label}</span>
            </span>
            <span className="h-1.5 bg-muted">
              <span
                className="block h-full bg-foreground"
                style={{ width: `${(row.value / top) * 100}%` }}
              />
            </span>
            <span className="text-right text-[13px] tabular-nums">{row.display ?? row.value}</span>
          </li>
        ))}
      </ul>
      {limit !== undefined && rows.length > limit && (
        <div>
          <Button size="sm" variant="ghost" onClick={() => setShowAll((all) => !all)}>
            {showAll ? 'Fewer' : `All ${rows.length}`}
          </Button>
        </div>
      )}
    </div>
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
    <ol className="flex flex-col divide-y divide-border">
      {entries.map(({ item, value, hint }) => {
        const brand = item.brandId ? data.lookups.brands.get(item.brandId)?.name : undefined
        return (
          <li key={item.id}>
            <Link
              to="/items/$itemId"
              params={{ itemId: item.id }}
              className="group flex items-center gap-3 py-2.5"
            >
              <ItemVisual item={item} className="aspect-[2/3] w-9 shrink-0" />
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="truncate text-[13px] leading-4 group-hover:underline">
                  {item.name}
                </span>
                <span className="truncate text-[11px] leading-4 text-muted-foreground">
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
