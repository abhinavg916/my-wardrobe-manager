import { CircleAlert } from 'lucide-react'
import type { Item } from '#shared/model/schema.ts'
import type { PlannedDay } from '#shared/stylist/week-plan.ts'
import { DAY_TYPE_LABELS } from '#shared/stylist/day-types.ts'
import { listNouns } from '#shared/stylist/gaps.ts'
import { cx } from '@/lib/cx'
import { formatShortDate, formatWeekday } from '@/lib/format'
import type { ClosetData } from '../items/use-closet-data'
import { OutfitCollage } from '../outfits/outfit-card'
import { outfitItems } from '../outfits/outfit-utils'

export function lookItems(day: PlannedDay, data: ClosetData): Item[] {
  return day.look ? outfitItems({ itemIds: day.look.itemIds }, data) : []
}

export function wornOn(day: PlannedDay, data: ClosetData) {
  const ids = day.look?.itemIds ?? []
  const logged = new Set(
    data.wearLogs.filter((log) => log.date === day.date).flatMap((log) => log.itemIds),
  )
  return ids.length > 0 && ids.every((id) => logged.has(id))
}

type DayCardProps = {
  day: PlannedDay
  data: ClosetData
  selected: boolean
  today: string
  onSelect: () => void
}

export function DayCard({ day, data, selected, today, onSelect }: DayCardProps) {
  const items = lookItems(day, data)
  const isAccessory = (item: Item) =>
    data.lookups.categories.get(item.categoryId)?.group === 'accessories'
  const worn = wornOn(day, data)
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className="group flex min-w-0 flex-col gap-2 text-left outline-offset-4"
    >
      <span className="flex items-baseline justify-between gap-2 text-[10px] leading-4 tracking-[0.12em] uppercase">
        <span className={cx('truncate', day.date === today && 'font-semibold')}>
          {day.date === today ? 'Today' : formatWeekday(day.date)} {formatShortDate(day.date)}
        </span>
        <span className="shrink-0 text-fg-muted">{DAY_TYPE_LABELS[day.type]}</span>
      </span>
      {day.look ? (
        <span className="relative block">
          <OutfitCollage
            items={items.filter((item) => !isAccessory(item))}
            className={cx(
              'aspect-[4/5] outline-1 transition-[outline-color]',
              selected ? 'outline-fg' : 'outline-transparent group-hover:outline-line-strong',
            )}
          />
          {(worn || day.look.relaxed.length > 0) && (
            <span className="label-caps absolute top-0 left-0 flex items-center gap-1 bg-canvas px-2 py-1">
              {worn ? (
                'Worn'
              ) : (
                <>
                  <CircleAlert size={11} />
                  Repeats
                </>
              )}
            </span>
          )}
        </span>
      ) : (
        <span
          className={cx(
            'grid aspect-[4/5] place-items-center bg-surface-2 p-4 text-center text-[11px] leading-4 text-fg-muted outline-1',
            selected ? 'outline-fg' : 'outline-transparent',
          )}
        >
          No {listNouns(day.missing)} for {day.season}
        </span>
      )}
      <span className="flex flex-col">
        {items.map((item) => (
          <span
            key={item.id}
            className={cx(
              'truncate text-[11px] leading-[18px]',
              item.status === 'wishlist' ? 'text-fg-subtle' : 'text-fg',
            )}
          >
            {item.name}
          </span>
        ))}
      </span>
    </button>
  )
}
