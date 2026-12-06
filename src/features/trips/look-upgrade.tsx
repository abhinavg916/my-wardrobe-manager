import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import type { Item } from '#shared/model/schema.ts'
import type { LookUpgrade } from '#shared/scores/trip-upgrades.ts'
import { Button } from '@/components/ui/button'
import { readOnly } from '@/lib/read-only'
import type { ClosetData } from '@/common/closet-data'
import { ItemVisual } from '@/common/item-visual'
import { outfitItems } from '@/common/outfit-items'
import { formatScore, ScoreBadge } from '@/common/score-badge'

function Pieces({ label, items }: { label: string; items: readonly Item[] }) {
  if (items.length === 0) return null
  return (
    <p className="flex gap-3 text-[11px] leading-4">
      <span className="w-6 shrink-0 text-muted-foreground">{label}</span>
      <span className="text-muted-foreground">{items.map((item) => item.name).join(', ')}</span>
    </p>
  )
}

export function LookUpgradePanel({
  upgrade,
  current,
  subject,
  data,
  onApply,
}: {
  upgrade: LookUpgrade
  current: readonly Item[]
  subject: string
  data: ClosetData
  onApply: () => Promise<void>
}) {
  const [applying, setApplying] = useState(false)
  const proposed = outfitItems({ itemIds: upgrade.itemIds }, data)
  const kept = new Set(current.map((item) => item.id))
  const incoming = proposed.filter((item) => !kept.has(item.id))
  const outgoing = current.filter((item) => !upgrade.itemIds.includes(item.id))

  return (
    <div className="flex flex-col gap-3 border border-border p-4">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-sm font-medium">
          {upgrade.from ? 'A better look' : 'A look for this'}
        </span>
        <span className="flex items-baseline gap-2">
          <ScoreBadge score={upgrade.to} label="Better look" subject={subject} />
          {upgrade.from && (
            <span className="text-[11px] text-muted-foreground tabular-nums">
              +{formatScore(upgrade.gain)}
            </span>
          )}
        </span>
      </div>
      <div className="grid grid-cols-4 gap-1.5">
        {proposed.map((item) => (
          <Link
            key={item.id}
            to="/items/$itemId"
            params={{ itemId: item.id }}
            title={item.name}
            className="outline-offset-1 hover:outline-1 hover:outline-foreground"
          >
            <ItemVisual item={item} className="aspect-[3/4]" />
          </Link>
        ))}
      </div>
      <div className="flex flex-col gap-1">
        <Pieces label="In" items={incoming} />
        <Pieces label="Out" items={outgoing} />
      </div>
      {!readOnly && (
        <Button
          size="sm"
          disabled={applying}
          onClick={() => {
            setApplying(true)
            void onApply().finally(() => setApplying(false))
          }}
        >
          Use this look
        </Button>
      )}
    </div>
  )
}
