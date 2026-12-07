import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/field'

export function LookNoteEditor({
  note,
  written,
  onSave,
  onCancel,
}: {
  note: string
  written: string
  onSave: (text: string) => void
  onCancel: () => void
}) {
  const [text, setText] = useState(note)
  const save = () => onSave(text.trim())
  return (
    <div className="flex flex-col gap-2">
      <Textarea
        aria-label="Note"
        value={text}
        onValueChange={setText}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.preventDefault()
            onCancel()
          }
          if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) save()
        }}
        rows={4}
        maxLength={1000}
        autoFocus
      />
      <div className="flex items-center gap-2">
        <Button size="sm" variant="primary" onClick={save}>
          Save
        </Button>
        <Button size="sm" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button size="sm" variant="ghost" className="ml-auto" onClick={() => setText(written)}>
          Write from the pieces
        </Button>
      </div>
    </div>
  )
}
