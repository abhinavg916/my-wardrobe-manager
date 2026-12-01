import { useSuspenseQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import type { Outfit, Trip, TripLook } from '#shared/model/schema.ts'
import type { LookUpgrade } from '#shared/scores/trip-upgrades.ts'
import { tripUpgrades } from '#shared/scores/trip-upgrades.ts'
import { toast } from '@/components/ui/toast'
import { feedbackQuery, tripsQuery, useSaveOutfit, useSaveTrip } from '@/lib/api/queries'
import { plural } from '@/lib/format'
import type { ClosetData } from '@/common/closet-data'
import { useStylistContext } from '@/common/stylist-context'
import { lookOutfit } from './trip-utils'
import { tripLookInputs } from './use-trip-scores'

export type TripUpgrades = {
  count: number
  of: (look: TripLook) => LookUpgrade | undefined
  apply: (looks: readonly TripLook[]) => Promise<void>
}

const outfitInput = ({ id, createdAt, ...input }: Outfit) => input
const tripInput = ({ id, createdAt, ...input }: Trip) => input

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
    const uses = new Map<string, number>()
    for (const look of trips.flatMap((entry) => entry.days.flatMap((day) => day.looks))) {
      if (look.outfitId) uses.set(look.outfitId, (uses.get(look.outfitId) ?? 0) + 1)
    }
    const restore: (() => Promise<unknown>)[] = []
    const repointed = new Map<TripLook, string>()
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
      updated++
    }
    if (repointed.size > 0) {
      const days = trip.days.map((day) => ({
        ...day,
        looks: day.looks.map((look) => {
          const outfitId = repointed.get(look)
          return outfitId ? { ...look, outfitId } : look
        }),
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
