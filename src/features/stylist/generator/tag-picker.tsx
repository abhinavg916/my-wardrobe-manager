import { Plus, X } from 'lucide-react'
import { useState } from 'react'
import type { IdeaTag, IdeaTagKind } from '#shared/outfit-ideas/tags.ts'
import { IDEA_TAG_KINDS, IDEA_TAG_KIND_LABELS } from '#shared/outfit-ideas/tags.ts'
import { Button } from '@/components/ui/button'
import { Chip } from '@/components/ui/choice'

type TagPickerProps = {
  tags: readonly IdeaTag[]
  selected: readonly IdeaTag[]
  next: readonly IdeaTag[]
  onAdd: (id: string) => void
  onRemove: (id: string) => void
  onClear: () => void
}

export function TagPicker({ tags, selected, next, onAdd, onRemove, onClear }: TagPickerProps) {
  const [browsing, setBrowsing] = useState(false)
  const chosen = new Set(selected.map((tag) => tag.id))
  const starters = tags.filter((tag) => tag.kind === 'occasion')
  const suggestions = selected.length > 0 ? next : starters
  const groups = IDEA_TAG_KINDS.map((kind: IdeaTagKind) => ({
    kind,
    tags: tags.filter((tag) => tag.kind === kind),
  })).filter((group) => group.tags.length > 0)

  return (
    <div className="flex flex-col gap-5">
      {selected.length > 0 && (
        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium text-muted-foreground">Your picks</span>
          <div className="flex flex-wrap items-center gap-2">
            {selected.map((tag) => (
              <Chip
                key={tag.id}
                pressed
                icon={<X size={12} />}
                aria-label={`Remove ${tag.label}`}
                onClick={() => onRemove(tag.id)}
              >
                {tag.label}
              </Chip>
            ))}
            <Button size="sm" variant="ghost" onClick={onClear}>
              Clear
            </Button>
          </div>
        </div>
      )}
      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium text-muted-foreground">
          {selected.length > 0 ? 'Suggested next' : 'Start with the occasion'}
        </span>
        {suggestions.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {suggestions.map((tag) => (
              <Chip key={tag.id} icon={<Plus size={12} />} onClick={() => onAdd(tag.id)}>
                {tag.label}
              </Chip>
            ))}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">
            Nothing more to narrow down: generate, or remove a pick.
          </p>
        )}
      </div>
      <div>
        <Button size="sm" variant="ghost" onClick={() => setBrowsing((open) => !open)}>
          {browsing ? 'Hide all tags' : 'All tags'}
        </Button>
      </div>
      {browsing && (
        <div className="grid grid-cols-[8rem_minmax(0,1fr)] gap-x-6 gap-y-4 border-t border-border pt-5">
          {groups.map((group) => (
            <div key={group.kind} className="contents">
              <span className="text-sm font-medium pt-2 text-muted-foreground">
                {IDEA_TAG_KIND_LABELS[group.kind]}
              </span>
              <div className="flex flex-wrap gap-2">
                {group.tags.map((tag) => (
                  <Chip
                    key={tag.id}
                    pressed={chosen.has(tag.id)}
                    onClick={() => (chosen.has(tag.id) ? onRemove(tag.id) : onAdd(tag.id))}
                  >
                    {tag.label}
                  </Chip>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
