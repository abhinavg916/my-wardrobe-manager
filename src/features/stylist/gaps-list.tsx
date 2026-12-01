import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import type { Gap, GapKind } from '#shared/stylist/gaps.ts'
import { Button } from '@/components/ui/button'
import { ItemVisual } from '@/common/item-visual'
import type { ClosetData } from '@/common/closet-data'

const kindLabels: Record<GapKind, string> = {
  week: 'This week',
  unlock: 'Complete an outfit',
  core: 'Basics',
  season: 'Season',
  occasion: 'Occasion',
}

const MAX_THUMBS = 5
const FIRST_GAPS = 3

export function GapsList({ gaps, data }: { gaps: readonly Gap[]; data: ClosetData }) {
  const [showAll, setShowAll] = useState(false)
  if (gaps.length === 0) return <p className="py-2 text-sm text-fg-subtle">No gaps right now.</p>
  const shown = showAll ? gaps : gaps.slice(0, FIRST_GAPS)
  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col divide-y divide-line border-y border-line">
        {shown.map((gap) => {
          const fillers = gap.itemIds
            .map((id) => data.items.find((item) => item.id === id))
            .filter((item) => item !== undefined)
          return (
            <li
              key={gap.id}
              className="grid grid-cols-[9rem_minmax(0,1fr)_auto] items-center gap-6 py-5"
            >
              <span className="text-[10px] tracking-[0.14em] text-fg-muted uppercase">
                {kindLabels[gap.kind]}
              </span>
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="text-sm">{gap.title}</span>
                <span className="truncate text-xs text-fg-muted">{gap.detail}</span>
              </span>
              <span className="flex gap-1">
                {fillers.slice(0, MAX_THUMBS).map((item) => (
                  <Link
                    key={item.id}
                    to="/items/$itemId"
                    params={{ itemId: item.id }}
                    title={item.name}
                    className="w-8 outline-offset-1 hover:outline-1 hover:outline-fg"
                  >
                    <ItemVisual item={item} className="aspect-[2/3]" />
                  </Link>
                ))}
                {fillers.length > MAX_THUMBS && (
                  <span className="grid aspect-[2/3] w-8 place-items-center bg-surface-2 text-[10px] text-fg-muted">
                    +{fillers.length - MAX_THUMBS}
                  </span>
                )}
              </span>
            </li>
          )
        })}
      </ul>
      {gaps.length > FIRST_GAPS && (
        <div>
          <Button
            size="sm"
            variant="ghost"
            className="-ml-3"
            onClick={() => setShowAll((all) => !all)}
          >
            {showAll ? 'Fewer gaps' : `All ${gaps.length} gaps`}
          </Button>
        </div>
      )}
    </div>
  )
}
