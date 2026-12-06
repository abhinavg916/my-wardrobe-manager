import { addDays } from '#shared/calendar/dates.ts'
import type { Outfit, Trip, TripDay, TripInput, TripLook } from '#shared/model/schema.ts'
import { toast } from '@/components/ui/toast'
import { useSaveTrip } from '@/lib/api/queries'

export const tripInput = ({ id: _id, createdAt: _createdAt, ...input }: Trip): TripInput => input

export function datesBetween(start: string, end: string) {
  const dates: string[] = []
  for (let date = start; date <= end && dates.length <= 60; date = addDays(date, 1)) {
    dates.push(date)
  }
  return dates
}

export const newDay = (date: string): TripDay => ({ date, looks: [{ label: 'Day' }] })

export function withDates(days: readonly TripDay[], start: string, end: string): TripDay[] {
  return datesBetween(start, end).flatMap((date) => {
    const rows = days.filter((row) => row.date === date)
    return rows.length > 0 ? rows : [newDay(date)]
  })
}

export function replaceDate(days: readonly TripDay[], date: string, rows: readonly TripDay[]) {
  const at = days.findIndex((row) => row.date === date)
  const rest = days.filter((row) => row.date !== date)
  const index = at === -1 ? rest.length : at
  return [...rest.slice(0, index), ...rows, ...rest.slice(index)]
}

export type LookAt = { row: number; look: number }

export function lookAt(trip: Trip, at: LookAt): TripLook | undefined {
  return trip.days[at.row]?.looks[at.look]
}

export function setLook(trip: Trip, at: LookAt, patch: Partial<TripLook>): TripDay[] {
  return trip.days.map((row, rowIndex) =>
    rowIndex !== at.row
      ? row
      : {
          ...row,
          looks: row.looks.map((look, lookIndex) =>
            lookIndex === at.look ? { ...look, ...patch } : look,
          ),
        },
  )
}

export function useChangeTrip() {
  const saveTrip = useSaveTrip()
  return (trip: Trip, days: TripDay[], title: string) =>
    saveTrip.mutate(
      { id: trip.id, input: { ...tripInput(trip), days } },
      {
        onSuccess: () =>
          toast.undoable({
            tone: 'success',
            title,
            onUndo: () => saveTrip.mutate({ id: trip.id, input: tripInput(trip) }),
          }),
      },
    )
}

export const outfitInput = ({ id: _id, createdAt: _createdAt, ...input }: Outfit) => input

export function outfitUses(trips: readonly Trip[]) {
  const uses = new Map<string, number>()
  for (const look of trips.flatMap((trip) => trip.days.flatMap((row) => row.looks))) {
    if (look.outfitId) uses.set(look.outfitId, (uses.get(look.outfitId) ?? 0) + 1)
  }
  return uses
}
