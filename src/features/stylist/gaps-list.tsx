import { Check, Heart, Search } from 'lucide-react'
import { useState } from 'react'
import type { GapArea, GapPriority, WardrobeGap } from '#shared/wardrobe/gaps.ts'
import { Button } from '@/components/ui/button'
import type { Tone } from '@/components/ui/display'
import { Badge } from '@/components/ui/display'
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from '@/components/ui/item'
import { toast } from '@/components/ui/toast'
import { useSaveItem } from '@/lib/api/queries'
import { readOnly } from '@/lib/read-only'
import type { ClosetData } from '@/common/closet-data'
import type { RequestValues } from '@/common/request-item-dialog'

const priorityLabels: Record<GapPriority, string> = {
  must: 'Must',
  should: 'Should',
  could: 'Could',
}

const priorityTones: Record<GapPriority, Tone> = {
  must: 'warning',
  should: 'info',
  could: 'outline',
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

type RequestHandler = (initial: RequestValues) => void

function GapRow({
  gap,
  data,
  onRequest,
}: {
  gap: WardrobeGap
  data: ClosetData
  onRequest: RequestHandler
}) {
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
    <Item variant="outline">
      <ItemContent>
        <ItemTitle>
          {gap.title}
          <Badge tone={priorityTones[gap.priority]}>{priorityLabels[gap.priority]}</Badge>
        </ItemTitle>
        <ItemDescription>
          {areaLabels[gap.area]} · {gap.tip}
        </ItemDescription>
      </ItemContent>
      {!readOnly && category && (
        <ItemActions>
          <Button
            size="sm"
            variant="ghost"
            icon={Search}
            title="Ask Claude to find options"
            onClick={() =>
              onRequest({
                text: `${gap.suggestion.name}. ${gap.tip}`,
                filters: { categoryId: category.id },
              })
            }
          >
            Find
          </Button>
          <Button
            size="sm"
            icon={added ? Check : Heart}
            disabled={added || saveItem.isPending}
            onClick={add}
          >
            {added ? 'On the wishlist' : 'Add to wishlist'}
          </Button>
        </ItemActions>
      )}
    </Item>
  )
}

export function GapsList({
  gaps,
  data,
  onRequest,
}: {
  gaps: readonly WardrobeGap[]
  data: ClosetData
  onRequest: RequestHandler
}) {
  const [showAll, setShowAll] = useState(false)
  if (gaps.length === 0) {
    return <p className="py-2 text-sm text-muted-foreground">Every essential is covered.</p>
  }
  const shown = showAll ? gaps : gaps.slice(0, FIRST)
  return (
    <div className="flex flex-col gap-3">
      <ItemGroup>
        {shown.map((gap) => (
          <GapRow key={gap.id} gap={gap} data={data} onRequest={onRequest} />
        ))}
      </ItemGroup>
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
