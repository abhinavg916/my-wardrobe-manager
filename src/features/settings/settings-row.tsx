import { ArrowDown, ArrowUp, Pencil, Trash2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { IconButton } from '@/components/ui/button'
import { Tooltip } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'

export function moveWithin<T>(list: readonly T[], index: number, offset: -1 | 1): T[] {
  const target = index + offset
  const next = [...list]
  const moving = next[index]
  const other = next[target]
  if (moving === undefined || other === undefined) return next
  next[index] = other
  next[target] = moving
  return next
}

type SettingsRowProps = {
  name: string
  meta?: ReactNode
  nested?: boolean
  canMoveUp: boolean
  canMoveDown: boolean
  onMove: (offset: -1 | 1) => void
  onEdit: () => void
  onDelete: () => void
  deleteBlockedReason?: string
}

export function SettingsRow({
  name,
  meta,
  nested = false,
  canMoveUp,
  canMoveDown,
  onMove,
  onEdit,
  onDelete,
  deleteBlockedReason,
}: SettingsRowProps) {
  return (
    <li
      className={cn(
        'group flex h-12 items-center gap-3 border-b border-border pr-1 last:border-b-0',
        nested ? 'pl-8' : 'pl-0',
      )}
    >
      {nested && <span aria-hidden className="-ml-5 h-px w-3 bg-muted-foreground/40" />}
      <span className="min-w-0 flex-1 truncate text-sm">{name}</span>
      {meta !== undefined && (
        <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{meta}</span>
      )}
      <span className="flex shrink-0 items-center opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
        <IconButton
          icon={ArrowUp}
          size="sm"
          label={`Move ${name} up`}
          disabled={!canMoveUp}
          onClick={() => onMove(-1)}
        />
        <IconButton
          icon={ArrowDown}
          size="sm"
          label={`Move ${name} down`}
          disabled={!canMoveDown}
          onClick={() => onMove(1)}
        />
        <IconButton icon={Pencil} size="sm" label={`Edit ${name}`} onClick={onEdit} />
        {deleteBlockedReason ? (
          <Tooltip content={deleteBlockedReason}>
            <span tabIndex={0} aria-label={deleteBlockedReason} className="inline-flex">
              <IconButton icon={Trash2} size="sm" label={`Delete ${name}`} disabled />
            </span>
          </Tooltip>
        ) : (
          <IconButton icon={Trash2} size="sm" label={`Delete ${name}`} onClick={onDelete} />
        )}
      </span>
    </li>
  )
}
