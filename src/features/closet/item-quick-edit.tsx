import type { Item } from '#shared/model/schema.ts'
import { SEASONS } from '#shared/model/schema.ts'
import { ChipGroup } from '@/components/ui/choice'
import { MultiCombobox } from '@/components/ui/combobox'
import { usePatchItem } from '@/lib/api/queries'
import type { ClosetData } from '@/common/closet-data'
import { seasonLabels } from '@/common/labels'
import { occasionOptions, tagOptions } from '@/common/options'
import { SeasonDot } from '@/common/tones'

const seasonOptions = SEASONS.map((season) => ({
  value: season,
  label: seasonLabels[season],
  icon: <SeasonDot season={season} />,
}))

export function SeasonsEditor({ item }: { item: Item }) {
  const patchItem = usePatchItem()
  return (
    <ChipGroup
      aria-label="Seasons"
      options={seasonOptions}
      value={item.seasons}
      onValueChange={(seasons) => patchItem.mutate({ id: item.id, patch: { seasons } })}
    />
  )
}

export function OccasionsEditor({ item, data }: { item: Item; data: ClosetData }) {
  const patchItem = usePatchItem()
  return (
    <MultiCombobox
      options={occasionOptions(data)}
      value={item.occasionIds}
      onValueChange={(occasionIds) => patchItem.mutate({ id: item.id, patch: { occasionIds } })}
      placeholder="Add an occasion"
    />
  )
}

export function TagsEditor({ item, data }: { item: Item; data: ClosetData }) {
  const patchItem = usePatchItem()
  const save = (tags: string[]) => patchItem.mutate({ id: item.id, patch: { tags } })
  return (
    <MultiCombobox
      options={tagOptions(data.items)}
      value={item.tags}
      onValueChange={save}
      onCreate={(text) => save([...item.tags, text.toLowerCase()])}
      placeholder="Add a tag"
    />
  )
}
