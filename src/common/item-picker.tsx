import { Check, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { CategoryGroup, Item } from '#shared/model/schema.ts'
import { CATEGORY_GROUPS } from '#shared/model/schema.ts'
import { isOwned } from '#shared/stats/wear-stats.ts'
import { SegmentedControl } from '@/components/ui/choice'
import { Input } from '@/components/ui/field'
import type { Option } from '@/components/ui/option'
import { cx } from '@/lib/cx'
import { ItemVisual } from './item-visual'
import { groupLabels } from './labels'
import { matchesQuery } from './closet-lookups'
import type { ClosetData } from './closet-data'

type Scope = 'all' | 'owned' | 'wishlist'

const scopeOptions: Option<Scope>[] = [
  { value: 'all', label: 'All' },
  { value: 'owned', label: 'Owned' },
  { value: 'wishlist', label: 'Wishlist' },
]

const groupOptions: Option<CategoryGroup | 'all'>[] = [
  { value: 'all', label: 'All' },
  ...CATEGORY_GROUPS.map((group) => ({ value: group, label: groupLabels[group] })),
]

export function groupRank(item: Item, data: Pick<ClosetData, 'lookups'>) {
  const group = data.lookups.categories.get(item.categoryId)?.group
  return group ? CATEGORY_GROUPS.indexOf(group) : CATEGORY_GROUPS.length
}

type ItemPickerProps = {
  data: ClosetData
  candidates: readonly Item[]
  selected: readonly string[]
  onToggle: (id: string) => void
  showScope?: boolean
}

export function ItemPicker({
  data,
  candidates,
  selected,
  onToggle,
  showScope = false,
}: ItemPickerProps) {
  const [q, setQ] = useState('')
  const [group, setGroup] = useState<CategoryGroup | 'all'>('all')
  const [scope, setScope] = useState<Scope>('all')

  const visible = useMemo(
    () =>
      candidates
        .filter((item) =>
          scope === 'all' ? true : scope === 'owned' ? isOwned(item) : item.status === 'wishlist',
        )
        .filter((item) => matchesQuery(item, q, data.lookups))
        .filter(
          (item) =>
            group === 'all' || data.lookups.categories.get(item.categoryId)?.group === group,
        )
        .sort((a, b) => groupRank(a, data) - groupRank(b, data) || a.name.localeCompare(b.name)),
    [candidates, scope, q, group, data],
  )

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <div className="w-72">
          <Input
            icon={Search}
            value={q}
            onValueChange={setQ}
            placeholder="Search pieces…"
            aria-label="Search pieces"
          />
        </div>
        {showScope && (
          <div className="ml-auto">
            <SegmentedControl
              aria-label="Show"
              options={scopeOptions}
              value={scope}
              onValueChange={setScope}
            />
          </div>
        )}
      </div>
      <SegmentedControl
        aria-label="Category group"
        options={groupOptions}
        value={group}
        onValueChange={setGroup}
      />
      {visible.length === 0 ? (
        <p className="py-10 text-center text-sm text-fg-muted">No pieces match.</p>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-x-3 gap-y-5">
          {visible.map((item) => {
            const isSelected = selected.includes(item.id)
            const brand = item.brandId ? data.lookups.brands.get(item.brandId)?.name : undefined
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onToggle(item.id)}
                className="group flex flex-col gap-2 text-left"
              >
                <span
                  className={cx(
                    'relative block outline-offset-2 transition-[outline-color]',
                    isSelected
                      ? 'outline-2 outline-fg'
                      : 'outline-1 outline-transparent group-hover:outline-line-strong',
                  )}
                >
                  <ItemVisual item={item} className="aspect-[2/3]" />
                  {isSelected && (
                    <span className="absolute top-0 right-0 grid size-6 place-items-center bg-fg text-canvas">
                      <Check size={14} strokeWidth={2.5} />
                    </span>
                  )}
                  {item.status === 'wishlist' && (
                    <span className="absolute bottom-0 left-0 bg-canvas px-1.5 py-0.5 text-[9px] tracking-[0.12em] uppercase">
                      Wishlist
                    </span>
                  )}
                </span>
                <span className="flex flex-col gap-0.5">
                  <span className="truncate text-[11px] leading-4 tracking-[0.06em] uppercase">
                    {item.name}
                  </span>
                  {brand && (
                    <span className="truncate text-[11px] leading-4 text-fg-muted">{brand}</span>
                  )}
                </span>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
