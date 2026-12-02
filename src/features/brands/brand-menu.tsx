import { Ellipsis, Pencil, Trash2 } from 'lucide-react'
import type { Brand, BrandRank } from '#shared/model/schema.ts'
import { BRAND_RANKS } from '#shared/model/schema.ts'
import type { ButtonSize } from '@/components/ui/button'
import { IconButton } from '@/components/ui/button'
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '@/components/ui/menu'
import { queryKeys, useSaveBrand } from '@/lib/api/queries'
import { plural } from '@/lib/format'
import { useUndoableDelete } from '@/lib/undoable-delete'

export function BrandMenu({
  brand,
  used,
  onEdit,
  size = 'sm',
}: {
  brand: Brand
  used: number
  onEdit: () => void
  size?: ButtonSize
}) {
  const saveBrand = useSaveBrand()
  const undoableDelete = useUndoableDelete()

  const moveTo = (rank: BrandRank) => {
    const { id, ...input } = brand
    saveBrand.mutate({ id, input: { ...input, rank } })
  }

  return (
    <Menu>
      <MenuTrigger
        render={<IconButton size={size} icon={Ellipsis} label={`${brand.name} actions`} />}
      />
      <MenuContent>
        <MenuItem icon={Pencil} onClick={onEdit}>
          Edit
        </MenuItem>
        <MenuSeparator />
        {BRAND_RANKS.filter((rank) => rank !== brand.rank).map((rank) => (
          <MenuItem key={rank} onClick={() => moveTo(rank)}>
            Move to {rank}
          </MenuItem>
        ))}
        <MenuSeparator />
        {used > 0 ? (
          <MenuItem icon={Trash2} disabled>
            Used by {plural(used, 'piece')}
          </MenuItem>
        ) : (
          <MenuItem
            icon={Trash2}
            tone="danger"
            onClick={() =>
              undoableDelete({
                id: brand.id,
                path: `/brands/${brand.id}`,
                title: `Deleted “${brand.name}”`,
                invalidate: [queryKeys.brands],
              })
            }
          >
            Delete
          </MenuItem>
        )}
      </MenuContent>
    </Menu>
  )
}
