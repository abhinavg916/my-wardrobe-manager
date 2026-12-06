import { toLocalIsoMonth } from '#shared/calendar/dates.ts'
import type { Item, ItemInput, ItemStatus, Season } from '#shared/model/schema.ts'
import { toast } from '@/components/ui/toast'
import type { ItemChange } from '@/lib/api/queries'
import { usePatchItems } from '@/lib/api/queries'
import { plural } from '@/lib/format'

const statusTitles: Record<ItemStatus, (count: string) => string> = {
  active: (count) => `${count} back in your closet`,
  laundry: (count) => `${count} in the wash`,
  stored: (count) => `${count} stored away`,
  retired: (count) => `${count} retired`,
  wishlist: (count) => `${count} moved to your wishlist`,
}

const previousOf = (item: Item, patch: Partial<ItemInput>): Partial<ItemInput> =>
  Object.fromEntries(Object.keys(patch).map((key) => [key, item[key as keyof ItemInput]]))

export function useItemChanges() {
  const patchItems = usePatchItems()

  const apply = (
    items: readonly Item[],
    patchFor: (item: Item) => Partial<ItemInput>,
    title: string,
    onDone?: () => void,
  ) => {
    if (items.length === 0) return
    const changes: ItemChange[] = items.map((item) => ({ id: item.id, patch: patchFor(item) }))
    const undo: ItemChange[] = items.map((item, index) => ({
      id: item.id,
      patch: previousOf(item, changes[index]?.patch ?? {}),
    }))
    patchItems.mutate(changes, {
      onSuccess: () => {
        onDone?.()
        toast.undoable({ tone: 'success', title, onUndo: () => patchItems.mutate(undo) })
      },
    })
  }

  const setStatus = (items: readonly Item[], status: ItemStatus, onDone?: () => void) => {
    const count = plural(items.length, 'piece')
    const buying = status === 'active' && items.every((item) => item.status === 'wishlist')
    apply(
      items,
      (item) =>
        item.status === 'wishlist' && status === 'active' && !item.purchasedAt
          ? { status, purchasedAt: toLocalIsoMonth() }
          : { status },
      buying ? `Bought ${count}` : statusTitles[status](count),
      onDone,
    )
  }

  const setSeason = (
    items: readonly Item[],
    season: Season,
    include: boolean,
    onDone?: () => void,
  ) =>
    apply(
      items,
      (item) => ({
        seasons: include
          ? [...new Set([...item.seasons, season])]
          : item.seasons.filter((existing) => existing !== season),
      }),
      `${include ? 'Added' : 'Removed'} ${season} ${include ? 'to' : 'from'} ${plural(items.length, 'piece')}`,
      onDone,
    )

  return { apply, setStatus, setSeason, isPending: patchItems.isPending }
}
