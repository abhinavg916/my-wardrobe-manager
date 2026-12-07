import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import type { Textile } from '#shared/fabrics/taxonomy.ts'
import type { ColorFamily, Fit, Item, Pattern, Season } from '#shared/model/schema.ts'
import { cn } from '@/lib/utils'
import { ItemVisual } from '@/common/item-visual'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Progress,
} from '@/components/ui/display'
import {
  Item as ItemRow,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from '@/components/ui/item'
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
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-2xl font-semibold tracking-tight tabular-nums">{value}</span>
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
    <Card className={cn('min-w-0', className)}>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {aside && <CardDescription>{aside}</CardDescription>}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  )
}

export function Quiet({ children }: { children: ReactNode }) {
  return <p className="py-2 text-sm text-muted-foreground">{children}</p>
}

export type ClosetFilter = {
  color?: ColorFamily[]
  category?: string[]
  brand?: string[]
  fabric?: Textile[]
  occasion?: string[]
  pattern?: Pattern[]
  fit?: Fit[]
  season?: Season[]
  noBrand?: boolean
}

export type BarRow = {
  key: string
  filter?: ClosetFilter
  label: ReactNode
  leading?: ReactNode
  value: number
  display?: ReactNode
  color?: string
  outlined?: boolean
}

const barLine = 'grid grid-cols-[9rem_1fr_3.5rem] items-center gap-3 text-sm'

function BarLine({ row, top }: { row: BarRow; top: number }) {
  const content = (
    <>
      <span className="flex min-w-0 items-center gap-2">
        {row.leading}
        <span className="truncate underline-offset-4 group-hover/bar:underline">{row.label}</span>
      </span>
      <Progress
        value={(row.value / top) * 100}
        color={row.color ?? 'var(--chart-1)'}
        outlined={row.outlined}
        aria-label={`${row.key} share`}
      />
      <span className="text-right tabular-nums">{row.display ?? row.value}</span>
    </>
  )
  if (!row.filter) return <div className={barLine}>{content}</div>
  return (
    <Link to="/closet" search={row.filter} className={cn(barLine, 'group/bar rounded-md')}>
      {content}
    </Link>
  )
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
          <li key={row.key}>
            <BarLine row={row} top={top} />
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
    <ItemGroup>
      {entries.map(({ item, value, hint }) => {
        const brand = item.brandId ? data.lookups.brands.get(item.brandId)?.name : undefined
        return (
          <ItemRow
            key={item.id}
            size="sm"
            render={<Link to="/items/$itemId" params={{ itemId: item.id }} />}
          >
            <ItemMedia variant="image">
              <ItemVisual item={item} className="size-full rounded-none" />
            </ItemMedia>
            <ItemContent className="min-w-0">
              <ItemTitle className="w-full truncate">{item.name}</ItemTitle>
              {(hint ?? brand) && (
                <ItemDescription className="truncate">{hint ?? brand}</ItemDescription>
              )}
            </ItemContent>
            <ItemActions className="tabular-nums">{value}</ItemActions>
          </ItemRow>
        )
      })}
    </ItemGroup>
  )
}
