import { Link } from '@tanstack/react-router'
import { CalendarCheck, Ellipsis, Pencil, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { WearLog } from '#shared/model/schema.ts'
import { Page } from '@/components/layout/page'
import { IconButton } from '@/components/ui/button'
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '@/components/ui/menu'
import { queryKeys } from '@/lib/api/queries'
import { formatDate, formatMonth, formatRelativeDay, formatWeekday, plural } from '@/lib/format'
import { useUndoableDelete } from '@/lib/undoable-delete'
import { ItemVisual } from '../items/item-visual'
import type { ClosetData } from '../items/use-closet-data'
import { useClosetData } from '../items/use-closet-data'
import { outfitItems } from '../outfits/outfit-utils'
import { LogComposer } from './log-composer'
import { logLabel } from './log-utils'
import { WearLogDialog } from './wear-log-dialog'

const MAX_THUMBS = 6

function LogEntry({
  log,
  data,
  onEdit,
}: {
  log: WearLog
  data: ClosetData
  onEdit: (log: WearLog) => void
}) {
  const undoableDelete = useUndoableDelete()
  const items = outfitItems(log, data)
  const shown = items.slice(0, MAX_THUMBS)
  const label = logLabel(log, data)
  const outfit = log.outfitId
    ? data.outfits.find((candidate) => candidate.id === log.outfitId)
    : undefined

  return (
    <li className="flex gap-4 py-4">
      <div className="flex w-10 shrink-0 flex-col items-center pt-0.5">
        <span className="text-xl leading-6 font-light">{Number(log.date.slice(8, 10))}</span>
        <span className="text-[10px] tracking-[0.14em] text-fg-muted uppercase">
          {formatWeekday(log.date)}
        </span>
      </div>
      <div className="min-w-0 flex-1">
        {outfit ? (
          <Link
            to="/outfits/$outfitId"
            params={{ outfitId: outfit.id }}
            className="block truncate text-[11px] leading-4 tracking-[0.06em] uppercase hover:underline"
          >
            {label}
          </Link>
        ) : (
          <p className="truncate text-[11px] leading-4 tracking-[0.06em] uppercase">{label}</p>
        )}
        <p className="text-[11px] leading-4 text-fg-muted">
          {plural(items.length, 'piece')} · {formatRelativeDay(log.date)}
        </p>
        <div className="mt-2.5 flex gap-1">
          {shown.map((item) => (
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
          {items.length > shown.length && (
            <span className="grid aspect-[2/3] w-8 place-items-center bg-surface-2 text-[10px] text-fg-muted">
              +{items.length - shown.length}
            </span>
          )}
        </div>
      </div>
      <Menu>
        <MenuTrigger render={<IconButton icon={Ellipsis} label="Actions" size="sm" />} />
        <MenuContent>
          <MenuItem icon={Pencil} onClick={() => onEdit(log)}>
            Edit
          </MenuItem>
          <MenuSeparator />
          <MenuItem
            icon={Trash2}
            tone="danger"
            onClick={() =>
              undoableDelete({
                id: log.id,
                path: `/wear-logs/${log.id}`,
                title: `Deleted wear on ${formatDate(log.date)}`,
                description: label,
                invalidate: [queryKeys.wearLogs],
              })
            }
          >
            Delete
          </MenuItem>
        </MenuContent>
      </Menu>
    </li>
  )
}

function LogHistory({ data, onEdit }: { data: ClosetData; onEdit: (log: WearLog) => void }) {
  const months = useMemo(() => {
    const sorted = [...data.wearLogs].sort((a, b) => b.date.localeCompare(a.date))
    const groups = new Map<string, WearLog[]>()
    for (const log of sorted) {
      const key = log.date.slice(0, 7)
      groups.set(key, [...(groups.get(key) ?? []), log])
    }
    return [...groups.entries()]
  }, [data.wearLogs])

  if (months.length === 0) {
    return (
      <div className="flex flex-col items-center border border-line px-6 py-14 text-center">
        <CalendarCheck size={26} strokeWidth={1.25} className="mb-5" />
        <p className="label-caps">Nothing logged yet</p>
        <p className="mt-2 max-w-60 text-sm text-fg-muted">
          Log what you wear to see wear counts, cost per wear and what you&apos;ve been neglecting.
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-8">
      {months.map(([month, logs]) => {
        const days = new Set(logs.map((log) => log.date)).size
        return (
          <section key={month}>
            <h3 className="flex items-baseline justify-between border-b border-fg pb-2">
              <span className="label-caps">{formatMonth(`${month}-01`)}</span>
              <span className="text-xs text-fg-muted">{plural(days, 'day')}</span>
            </h3>
            <ul className="divide-y divide-line">
              {logs.map((log) => (
                <LogEntry key={log.id} log={log} data={data} onEdit={onEdit} />
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}

export function LogPage() {
  const data = useClosetData()
  const [editing, setEditing] = useState<WearLog | null>(null)
  const daysLogged = new Set(data.wearLogs.map((log) => log.date)).size

  return (
    <Page
      bare
      title="Wear log"
      subtitle={
        data.wearLogs.length === 0
          ? 'Track what you wear, day by day'
          : `${plural(daysLogged, 'day')} logged`
      }
    >
      <div className="grid grid-cols-[minmax(0,1fr)_20rem] items-start gap-12">
        <LogComposer data={data} />
        <aside className="flex flex-col gap-4">
          <h2 className="label-caps">History</h2>
          <LogHistory data={data} onEdit={setEditing} />
        </aside>
      </div>
      <WearLogDialog
        log={editing}
        data={data}
        onOpenChange={(open) => {
          if (!open) setEditing(null)
        }}
      />
    </Page>
  )
}
