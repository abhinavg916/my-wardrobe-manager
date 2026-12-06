import { Check, Heart } from 'lucide-react'
import { useState } from 'react'
import type { GapArea, GapPriority, WardrobeGap } from '#shared/wardrobe/gaps.ts'
import { Button } from '@/components/ui/button'
import { toast } from '@/components/ui/toast'
import { useSaveItem } from '@/lib/api/queries'
import { cn } from '@/lib/utils'
import { readOnly } from '@/lib/read-only'
import type { ClosetData } from '@/common/closet-data'

const priorityLabels: Record<GapPriority, string> = {
  must: 'Must',
  should: 'Should',
  could: 'Could',
}

const areaLabels: Record<GapArea, string> = {
  headwear: 'Headwear',
  upper: 'Upper wear',
  lower: 'Lower wear',
  footwear: 'Footwear',
  innerwear: 'Innerwear',
  accessories: 'Accessories',
  freshness: 'Freshness',
  laundry: 'Cleaning & laundry',
}

const FIRST = 5

function GapRow({ gap, data }: { gap: WardrobeGap; data: ClosetData }) {
  const saveItem = useSaveItem()
  const [added, setAdded] = useState(false)
  const category = data.categories.find(
    (entry) => entry.name.toLowerCase() === gap.suggestion.category.toLowerCase(),
  )
  const add = () => {
    if (!category) return
    saveItem.mutate(
      { input: { name: gap.suggestion.name, categoryId: category.id, status: 'wishlist' } },
      {
        onSuccess: () => {
          setAdded(true)
          toast.success(`Added “${gap.suggestion.name}” to your wishlist`)
        },
      },
    )
  }
  return (
    <li className="grid grid-cols-[5rem_9rem_minmax(0,1fr)_auto] items-center gap-6 py-5">
      <span
        className={cn(
          'text-sm font-medium',
          gap.priority === 'must' ? 'text-foreground' : 'text-muted-foreground',
        )}
      >
        {priorityLabels[gap.priority]}
      </span>
      <span className="text-xs text-muted-foreground">{areaLabels[gap.area]}</span>
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="text-sm">{gap.title}</span>
        <span className="text-xs text-muted-foreground">{gap.tip}</span>
      </span>
      {!readOnly && category && (
        <Button
          size="sm"
          variant="ghost"
          icon={added ? Check : Heart}
          disabled={added || saveItem.isPending}
          onClick={add}
        >
          {added ? 'On the wishlist' : 'Add to wishlist'}
        </Button>
      )}
    </li>
  )
}

export function GapsList({ gaps, data }: { gaps: readonly WardrobeGap[]; data: ClosetData }) {
  const [showAll, setShowAll] = useState(false)
  if (gaps.length === 0) {
    return <p className="py-2 text-sm text-muted-foreground">Every essential is covered.</p>
  }
  const shown = showAll ? gaps : gaps.slice(0, FIRST)
  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col divide-y divide-border border-b border-border">
        {shown.map((gap) => (
          <GapRow key={gap.id} gap={gap} data={data} />
        ))}
      </ul>
      {gaps.length > FIRST && (
        <div>
          <Button size="sm" variant="ghost" onClick={() => setShowAll((all) => !all)}>
            {showAll ? 'Fewer gaps' : `All ${gaps.length} gaps`}
          </Button>
        </div>
      )}
    </div>
  )
}
