import { useNavigate } from '@tanstack/react-router'
import {
  CalendarRange,
  Layers,
  Package,
  PackageOpen,
  Shirt,
  ShoppingBag,
  Trash2,
  WashingMachine,
  X,
} from 'lucide-react'
import type { Item } from '#shared/model/schema.ts'
import { SEASONS } from '#shared/model/schema.ts'
import { Button, IconButton } from '@/components/ui/button'
import { Card } from '@/components/ui/display'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { plural } from '@/lib/format'
import { seasonLabels } from '@/common/labels'
import { SeasonDot } from '@/common/tones'
import { useItemChanges } from '@/common/item-changes'
import { useWearToday } from '@/common/use-wear-today'

type SelectionBarProps = {
  selected: readonly Item[]
  visibleCount: number
  onSelectAll: () => void
  onClear: () => void
}

const wearLabel = (items: readonly Item[]) =>
  items.length <= 3 ? items.map((item) => item.name).join(', ') : plural(items.length, 'piece')

export function SelectionBar({ selected, visibleCount, onSelectAll, onClear }: SelectionBarProps) {
  const navigate = useNavigate()
  const changes = useItemChanges()
  const wearToday = useWearToday()

  const active = selected.filter((item) => item.status === 'active')
  const away = selected.filter((item) => item.status === 'laundry' || item.status === 'stored')
  const wishlist = selected.filter((item) => item.status === 'wishlist')
  const owned = selected.filter((item) => item.status !== 'wishlist' && item.status !== 'retired')
  const outfitPieces = selected.filter((item) => item.status !== 'retired')

  if (selected.length === 0) {
    return (
      <Card
        size="sm"
        className="fixed bottom-8 left-1/2 z-40 -translate-x-1/2 flex-row items-center gap-3 px-4 py-2 shadow-lg"
      >
        <span className="text-sm text-muted-foreground">Pick pieces · Shift-click for a range</span>
        <Button size="sm" variant="ghost" onClick={onSelectAll}>
          Select all {visibleCount}
        </Button>
      </Card>
    )
  }

  return (
    <Card
      size="sm"
      className="fixed bottom-8 left-1/2 z-40 -translate-x-1/2 flex-row items-center gap-1.5 px-3 py-2 shadow-lg"
    >
      <span className="px-1 text-sm font-medium tabular-nums">{selected.length} selected</span>
      {selected.length < visibleCount && (
        <Button size="sm" variant="ghost" onClick={onSelectAll}>
          All {visibleCount}
        </Button>
      )}
      <span aria-hidden className="mx-1 h-5 w-px bg-border" />
      {active.length > 0 && (
        <Button
          size="sm"
          variant="primary"
          icon={Shirt}
          onClick={() => {
            wearToday(
              wearLabel(active),
              active.map((item) => item.id),
            )
            onClear()
          }}
        >
          Wear today
        </Button>
      )}
      {outfitPieces.length >= 2 && (
        <Button
          size="sm"
          icon={Layers}
          onClick={() =>
            void navigate({
              to: '/outfits/new',
              search: { item: outfitPieces.map((item) => item.id) },
            })
          }
        >
          Save as outfit
        </Button>
      )}
      {active.length > 0 && (
        <Button
          size="sm"
          icon={WashingMachine}
          onClick={() => changes.setStatus(active, 'laundry', onClear)}
        >
          Laundry
        </Button>
      )}
      {away.length > 0 && (
        <Button
          size="sm"
          icon={PackageOpen}
          onClick={() => changes.setStatus(away, 'active', onClear)}
        >
          Back in closet
        </Button>
      )}
      {active.length > 0 && (
        <Button
          size="sm"
          icon={Package}
          onClick={() => changes.setStatus(active, 'stored', onClear)}
        >
          Store
        </Button>
      )}
      {wishlist.length > 0 && (
        <Button
          size="sm"
          icon={ShoppingBag}
          onClick={() => changes.setStatus(wishlist, 'active', onClear)}
        >
          Mark as bought
        </Button>
      )}
      <Popover>
        <PopoverTrigger
          render={
            <Button size="sm" icon={CalendarRange}>
              Seasons
            </Button>
          }
        />
        <PopoverContent width="sm" align="center" side="top" title="Seasons">
          <ul className="flex flex-col gap-1">
            {SEASONS.map((season) => {
              const having = selected.filter((item) => item.seasons.includes(season)).length
              return (
                <li key={season} className="flex items-center gap-2 text-sm">
                  <SeasonDot season={season} />
                  <span className="flex-1">{seasonLabels[season]}</span>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {having}/{selected.length}
                  </span>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={having === selected.length}
                    onClick={() => changes.setSeason(selected, season, true)}
                  >
                    Add
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={having === 0}
                    onClick={() => changes.setSeason(selected, season, false)}
                  >
                    Remove
                  </Button>
                </li>
              )
            })}
          </ul>
        </PopoverContent>
      </Popover>
      {(owned.length > 0 || wishlist.length > 0) && (
        <Button
          size="sm"
          variant="ghost"
          icon={Trash2}
          onClick={() => changes.setStatus([...owned, ...wishlist], 'retired', onClear)}
        >
          {owned.length > 0 ? 'Retire' : 'Remove'}
        </Button>
      )}
      <IconButton icon={X} label="Clear selection" variant="ghost" onClick={onClear} />
    </Card>
  )
}
