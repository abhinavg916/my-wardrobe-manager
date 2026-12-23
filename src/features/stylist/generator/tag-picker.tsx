import { Plus, X } from 'lucide-react'
import type { ComponentProps } from 'react'
import { useState } from 'react'
import type { IdeaTag, IdeaTagKind } from '#shared/outfit-ideas/tags.ts'
import { IDEA_TAG_KINDS, IDEA_TAG_KIND_LABELS } from '#shared/outfit-ideas/tags.ts'
import { Button } from '@/components/ui/button'
import { Chip } from '@/components/ui/choice'
import { Tooltip } from '@/components/ui/tooltip'

type TagPickerProps = {
  tags: readonly IdeaTag[]
  starters: readonly IdeaTag[]
  selected: readonly IdeaTag[]
  next: readonly IdeaTag[]
  onAdd: (id: string) => void
  onRemove: (id: string) => void
  onClear: () => void
}

function TagChip({ tag, ...props }: ComponentProps<typeof Chip> & { tag: IdeaTag }) {
  const chip = <Chip {...props}>{tag.label}</Chip>
  return tag.hint ? (
    <Tooltip content={<p className="max-w-72">{tag.hint}</p>}>{chip}</Tooltip>
  ) : (
    chip
  )
}

export function TagPicker({
  tags,
  starters,
  selected,
  next,
  onAdd,
  onRemove,
  onClear,
}: TagPickerProps) {
  const [browsing, setBrowsing] = useState(false)
  const chosen = new Set(selected.map((tag) => tag.id))
  const suggestions = selected.length > 0 ? next : starters
  const groups = IDEA_TAG_KINDS.map((kind: IdeaTagKind) => ({
    kind,
    tags: tags.filter((tag) => tag.kind === kind),
  })).filter((group) => group.tags.length > 0)

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        {selected.map((tag) => (
          <TagChip
            key={tag.id}
            tag={tag}
            pressed
            icon={<X size={12} />}
            aria-label={`Remove ${tag.label}`}
            onClick={() => onRemove(tag.id)}
          />
        ))}
        {selected.length > 0 && suggestions.length > 0 && (
          <span aria-hidden className="mx-1 h-5 w-px bg-border" />
        )}
        {suggestions.map((tag) => (
          <TagChip key={tag.id} tag={tag} icon={<Plus size={12} />} onClick={() => onAdd(tag.id)} />
        ))}
        <Button size="sm" variant="ghost" onClick={() => setBrowsing((open) => !open)}>
          {browsing ? 'Fewer tags' : 'All tags'}
        </Button>
        {selected.length > 0 && (
          <Button size="sm" variant="ghost" onClick={onClear}>
            Clear
          </Button>
        )}
      </div>
      {browsing && (
        <div className="grid grid-cols-[8rem_minmax(0,1fr)] gap-x-6 gap-y-4 border-t pt-5">
          {groups.map((group) => (
            <div key={group.kind} className="contents">
              <span className="text-sm leading-7 font-medium text-muted-foreground">
                {IDEA_TAG_KIND_LABELS[group.kind]}
              </span>
              <div className="flex flex-wrap gap-2">
                {group.tags.map((tag) => (
                  <TagChip
                    key={tag.id}
                    tag={tag}
                    pressed={chosen.has(tag.id)}
                    onClick={() => (chosen.has(tag.id) ? onRemove(tag.id) : onAdd(tag.id))}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
