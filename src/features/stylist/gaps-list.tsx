import { Link } from '@tanstack/react-router'
import type { Gap, GapKind } from '#shared/stylist/gaps.ts'
import { ItemVisual } from '../items/item-visual'
import type { ClosetData } from '../items/use-closet-data'

const kindLabels: Record<GapKind, string> = {
  week: 'This week',
  unlock: 'Complete an outfit',
  core: 'Basics',
  season: 'Season',
  occasion: 'Occasion',
}

const MAX_THUMBS = 5

export function GapsList({ gaps, data }: { gaps: readonly Gap[]; data: ClosetData }) {
  if (gaps.length === 0) {
    return (
      <p className="py-2 text-sm text-fg-subtle">
        No gaps found: every occasion you dress for has a top, a bottom and shoes you own.
      </p>
    )
  }
  return (
    <ul className="flex flex-col divide-y divide-line border-y border-line">
      {gaps.map((gap) => {
        const fillers = gap.itemIds
          .map((id) => data.items.find((item) => item.id === id))
          .filter((item) => item !== undefined)
        return (
          <li
            key={gap.id}
            className="grid grid-cols-[9rem_minmax(0,1fr)_auto] items-center gap-6 py-4"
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
                  <ItemVisual item={item} showNoPhotoMark={false} className="aspect-[2/3]" />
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
  )
}
