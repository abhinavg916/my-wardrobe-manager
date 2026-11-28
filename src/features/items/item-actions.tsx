import { useQueryClient } from '@tanstack/react-query'
import {
  ArchiveRestore,
  Ellipsis,
  Package,
  PackageOpen,
  Pencil,
  ShoppingBag,
  Trash2,
  WashingMachine,
} from 'lucide-react'
import type { Item, ItemInput, ItemStatus } from '#shared/schema.ts'
import { toLocalIsoDate } from '#shared/dates.ts'
import type { ButtonVariant } from '@/components/ui/button'
import { IconButton } from '@/components/ui/button'
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '@/components/ui/menu'
import { toast } from '@/components/ui/toast'
import { api, errorMessage } from '@/lib/api/client'
import { queryKeys, usePatchItem } from '@/lib/api/queries'
import { pendingDeletes } from './pending-deletes'
import type { ClosetData } from './use-closet-data'

const statusMessages: Record<ItemStatus, (name: string) => string> = {
  wishlist: (name) => `“${name}” moved to your wishlist`,
  active: (name) => `“${name}” is back in your closet`,
  laundry: (name) => `“${name}” is in the laundry`,
  stored: (name) => `“${name}” is stored away`,
  retired: (name) => `Retired “${name}”`,
}

export function useItemActions(data: Pick<ClosetData, 'outfits' | 'wearLogs'>) {
  const queryClient = useQueryClient()
  const patchItem = usePatchItem()

  const isReferenced = (item: Item) =>
    data.outfits.some((outfit) => outfit.itemIds.includes(item.id)) ||
    data.wearLogs.some((log) => log.itemIds.includes(item.id))

  const setStatus = (item: Item, status: ItemStatus) => {
    const patch: Partial<ItemInput> = { status }
    if (item.status === 'wishlist' && status === 'active' && !item.purchasedAt) {
      patch.purchasedAt = toLocalIsoDate()
    }
    const previous = item.status
    patchItem.mutate(
      { id: item.id, patch },
      {
        onSuccess: () => {
          if (status === 'retired') {
            toast.undoable({
              title:
                previous === 'wishlist'
                  ? `Removed “${item.name}” from your wishlist`
                  : statusMessages.retired(item.name),
              description: 'It stays in your outfits and wear history.',
              onCommit: () => undefined,
              onUndo: () => patchItem.mutate({ id: item.id, patch: { status: previous } }),
            })
          } else {
            toast.success(
              item.status === 'wishlist' && status === 'active'
                ? `Bought “${item.name}”`
                : statusMessages[status](item.name),
            )
          }
        },
      },
    )
  }

  const remove = (item: Item, onRemoved?: () => void) => {
    pendingDeletes.add(item.id)
    onRemoved?.()
    toast.undoable({
      title: `Deleted “${item.name}”`,
      onCommit: () => {
        api
          .delete(`/items/${item.id}`)
          .catch((error: unknown) =>
            toast.error(`Could not delete “${item.name}”`, { description: errorMessage(error) }),
          )
          .finally(() => {
            void queryClient
              .invalidateQueries({ queryKey: queryKeys.items })
              .then(() => pendingDeletes.remove(item.id))
          })
      },
      onUndo: () => pendingDeletes.remove(item.id),
    })
  }

  return { isReferenced, setStatus, remove }
}

export type ItemActions = ReturnType<typeof useItemActions>

type ItemMenuProps = {
  item: Item
  actions: ItemActions
  onEdit: () => void
  onRemoved?: () => void
  variant?: ButtonVariant
}

export function ItemMenu({
  item,
  actions,
  onEdit,
  onRemoved,
  variant = 'secondary',
}: ItemMenuProps) {
  const referenced = actions.isReferenced(item)
  const set = (status: ItemStatus) => () => actions.setStatus(item, status)

  return (
    <Menu>
      <MenuTrigger
        render={<IconButton icon={Ellipsis} label={`Actions for ${item.name}`} variant={variant} />}
      />
      <MenuContent>
        <MenuItem icon={Pencil} onClick={onEdit}>
          Edit
        </MenuItem>
        {item.status === 'wishlist' && (
          <MenuItem icon={ShoppingBag} onClick={set('active')}>
            Mark as bought
          </MenuItem>
        )}
        {item.status === 'active' && (
          <>
            <MenuItem icon={WashingMachine} onClick={set('laundry')}>
              Send to laundry
            </MenuItem>
            <MenuItem icon={Package} onClick={set('stored')}>
              Store away
            </MenuItem>
          </>
        )}
        {(item.status === 'laundry' || item.status === 'stored') && (
          <MenuItem icon={PackageOpen} onClick={set('active')}>
            Back in closet
          </MenuItem>
        )}
        {item.status === 'retired' && (
          <MenuItem icon={ArchiveRestore} onClick={set('active')}>
            Bring back
          </MenuItem>
        )}
        <MenuSeparator />
        {referenced ? (
          item.status !== 'retired' && (
            <MenuItem icon={Trash2} tone="danger" onClick={set('retired')}>
              {item.status === 'wishlist' ? 'Remove from wishlist' : 'Retire'}
            </MenuItem>
          )
        ) : (
          <MenuItem icon={Trash2} tone="danger" onClick={() => actions.remove(item, onRemoved)}>
            Delete
          </MenuItem>
        )}
      </MenuContent>
    </Menu>
  )
}
