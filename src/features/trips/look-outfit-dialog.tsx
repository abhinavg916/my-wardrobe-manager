import { useSuspenseQuery } from '@tanstack/react-query'
import { useState } from 'react'
import type { Trip } from '#shared/model/schema.ts'
import { Button } from '@/components/ui/button'
import { SegmentedControl } from '@/components/ui/choice'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { toast } from '@/components/ui/toast'
import { tripsQuery, useSaveOutfit } from '@/lib/api/queries'
import { plural } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { ClosetData } from '@/common/closet-data'
import { ItemPicker } from '@/common/item-picker'
import { OutfitCollage } from '@/common/outfit-collage'
import { outfitItems, outfitTitle } from '@/common/outfit-items'
import type { LookAt } from './trip-edits'
import { lookAt, outfitInput, outfitUses, setLook, useChangeTrip } from './trip-edits'
import { lookOutfit } from './trip-utils'

type Mode = 'saved' | 'pieces'

const modeOptions: { value: Mode; label: string }[] = [
  { value: 'saved', label: 'Saved outfits' },
  { value: 'pieces', label: 'Pick pieces' },
]

function LookOutfitContent({
  trip,
  at,
  data,
  onDone,
}: {
  trip: Trip
  at: LookAt
  data: ClosetData
  onDone: () => void
}) {
  const { data: trips } = useSuspenseQuery(tripsQuery)
  const saveOutfit = useSaveOutfit()
  const changeTrip = useChangeTrip()
  const look = lookAt(trip, at)
  const current = lookOutfit(look?.outfitId, data)
  const [mode, setMode] = useState<Mode>(current ? 'pieces' : 'saved')
  const [picked, setPicked] = useState<string[]>(current?.itemIds ?? [])
  const label = look?.label ?? 'Look'

  const outfits = [...data.outfits].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const candidates = data.items.filter(
    (item) => item.status !== 'retired' || picked.includes(item.id),
  )

  const assign = (outfitId: string, title: string) => {
    changeTrip(trip, setLook(trip, at, { outfitId }), title)
    onDone()
  }

  const applyPieces = () => {
    if (current && outfitUses(trips).get(current.id) === 1) {
      saveOutfit.mutate(
        { id: current.id, input: { ...outfitInput(current), itemIds: picked } },
        {
          onSuccess: () =>
            toast.undoable({
              tone: 'success',
              title: `${label} updated`,
              onUndo: () => saveOutfit.mutate({ id: current.id, input: outfitInput(current) }),
            }),
        },
      )
      onDone()
      return
    }
    saveOutfit.mutate(
      {
        input: {
          name: `${trip.name} · ${label}`,
          itemIds: picked,
          occasionIds: current?.occasionIds ?? [],
          tags: current?.tags ?? [],
        },
      },
      { onSuccess: (created) => assign(created.id, `${label} updated`) },
    )
  }

  return (
    <DialogContent
      size="xl"
      title={`Outfit for ${label}`}
      footer={
        <>
          <Button variant="ghost" onClick={onDone}>
            Cancel
          </Button>
          {mode === 'pieces' && (
            <Button
              variant="primary"
              disabled={picked.length === 0 || saveOutfit.isPending}
              onClick={applyPieces}
            >
              Use {plural(picked.length, 'piece')}
            </Button>
          )}
        </>
      }
    >
      <div className="flex flex-col gap-5">
        <SegmentedControl
          aria-label="Choose from"
          options={modeOptions}
          value={mode}
          onValueChange={setMode}
        />
        {mode === 'saved' ? (
          outfits.length > 0 ? (
            <div className="grid grid-cols-5 gap-3">
              {outfits.map((outfit) => (
                <button
                  key={outfit.id}
                  type="button"
                  aria-pressed={outfit.id === current?.id}
                  onClick={() => assign(outfit.id, `${label}: ${outfitTitle(outfit)}`)}
                  className="group flex flex-col gap-2 text-left"
                >
                  <OutfitCollage
                    items={outfitItems(outfit, data)}
                    className={cn(
                      'aspect-[4/5] rounded-lg outline-offset-2',
                      outfit.id === current?.id
                        ? 'outline-2 outline-foreground'
                        : 'outline-1 outline-transparent group-hover:outline-muted-foreground/40',
                    )}
                  />
                  <span className="truncate text-sm">{outfitTitle(outfit)}</span>
                </button>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No saved outfits yet: pick pieces.</p>
          )
        ) : (
          <ItemPicker
            data={data}
            candidates={candidates}
            selected={picked}
            onToggle={(id) =>
              setPicked((ids) =>
                ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id],
              )
            }
            showScope
          />
        )}
      </div>
    </DialogContent>
  )
}

export function LookOutfitDialog({
  open,
  trip,
  at,
  data,
  onOpenChange,
}: {
  open: boolean
  trip: Trip
  at: LookAt | null
  data: ClosetData
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && at && (
        <LookOutfitContent
          key={`${at.row}-${at.look}`}
          trip={trip}
          at={at}
          data={data}
          onDone={() => onOpenChange(false)}
        />
      )}
    </Dialog>
  )
}
