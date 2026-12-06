import { useSuspenseQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import type { Trip, TripLook } from '#shared/model/schema.ts'
import type { LookUpgrade } from '#shared/scores/trip-upgrades.ts'
import { tripUpgrades } from '#shared/scores/trip-upgrades.ts'
import { toast } from '@/components/ui/toast'
import { feedbackQuery, tripsQuery, useSaveOutfit, useSaveTrip } from '@/lib/api/queries'
import { plural } from '@/lib/format'
import type { ClosetData } from '@/common/closet-data'
import { useStylistContext } from '@/common/stylist-context'
import { outfitInput, outfitUses, tripInput } from './trip-edits'
import { lookOutfit } from './trip-utils'
import { tripLookInputs } from './use-trip-scores'

export type TripUpgrades = {
  count: number
  of: (look: TripLook) => LookUpgrade | undefined
  apply: (looks: readonly TripLook[]) => Promise<void>
}

const GENERIC_PARTS = new Set(['quality', 'taste'])

const sentenceCase = (name: string) =>
  /^[A-Z][a-z]/.test(name) ? name.charAt(0).toLowerCase() + name.slice(1) : name

function listed(names: readonly string[]) {
  const [first, ...rest] = names
  if (!first) return ''
  const tail = rest.map(sentenceCase)
  const last = tail.pop()
  return last ? [first, ...tail].join(', ') + ` and ${last}` : first
}

function upgradeNote(upgrade: LookUpgrade, data: ClosetData) {
  const names = upgrade.itemIds.flatMap(
    (id) => data.items.find((item) => item.id === id)?.name ?? [],
  )
  const reason = upgrade.to.parts
    .filter((part) => part.note && part.value !== undefined && !GENERIC_PARTS.has(part.key))
    .sort((a, b) => b.weight * (b.value ?? 0) - a.weight * (a.value ?? 0))[0]?.note
  return [listed(names), reason]
    .filter(Boolean)
    .map((text) => text?.replace(/\.$/, ''))
    .join('. ')
    .concat('.')
}

export function useTripUpgrades(trip: Trip, data: ClosetData): TripUpgrades {
  const ctx = useStylistContext(data)
  const { data: feedback } = useSuspenseQuery(feedbackQuery)
  const { data: trips } = useSuspenseQuery(tripsQuery)
  const saveOutfit = useSaveOutfit()
  const saveTrip = useSaveTrip()

  const found = useMemo(() => {
    const { keys, inputs } = tripLookInputs(trip, data)
    const upgrades = tripUpgrades(ctx, feedback, inputs, trip.climate)
    return { keys, upgrades }
  }, [trip, data, ctx, feedback])

  const of = (look: TripLook) => {
    const key = found.keys.get(look)
    return key === undefined ? undefined : found.upgrades.get(key)
  }

  const apply = async (looks: readonly TripLook[]) => {
    const uses = outfitUses(trips)
    const restore: (() => Promise<unknown>)[] = []
    const repointed = new Map<TripLook, string>()
    const notes = new Map<TripLook, string>()
    let updated = 0
    for (const look of looks) {
      const upgrade = of(look)
      if (!upgrade) continue
      const outfit = lookOutfit(look.outfitId, data)
      if (outfit && uses.get(outfit.id) === 1) {
        await saveOutfit.mutateAsync({
          id: outfit.id,
          input: { ...outfitInput(outfit), itemIds: upgrade.itemIds },
        })
        restore.push(() => saveOutfit.mutateAsync({ id: outfit.id, input: outfitInput(outfit) }))
      } else {
        const created = await saveOutfit.mutateAsync({
          input: {
            name: `${trip.name} · ${look.label}`,
            itemIds: upgrade.itemIds,
            occasionIds: outfit?.occasionIds ?? [],
            tags: outfit?.tags ?? [],
          },
        })
        repointed.set(look, created.id)
      }
      if (look.notes) notes.set(look, upgradeNote(upgrade, data))
      updated++
    }
    if (repointed.size > 0 || notes.size > 0) {
      const days = trip.days.map((day) => ({
        ...day,
        looks: day.looks.map((look) => ({
          ...look,
          outfitId: repointed.get(look) ?? look.outfitId,
          notes: notes.get(look) ?? look.notes,
        })),
      }))
      await saveTrip.mutateAsync({ id: trip.id, input: { ...tripInput(trip), days } })
      restore.push(() => saveTrip.mutateAsync({ id: trip.id, input: tripInput(trip) }))
    }
    if (updated === 0) return
    toast.undoable({
      tone: 'success',
      title: updated === 1 ? 'Look updated' : `${plural(updated, 'look')} updated`,
      onUndo: () => void Promise.all(restore.map((undo) => undo())),
    })
  }

  return { count: found.upgrades.size, of, apply }
}
