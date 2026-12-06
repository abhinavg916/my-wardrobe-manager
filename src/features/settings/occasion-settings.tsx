import { zodResolver } from '@hookform/resolvers/zod'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import * as z from 'zod'
import type { Occasion, OccasionInput } from '#shared/model/schema.ts'
import { OccasionInputSchema } from '#shared/model/schema.ts'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Field, Input } from '@/components/ui/field'
import { Select } from '@/components/ui/select'
import { toast } from '@/components/ui/toast'
import { queryKeys, useSaveOccasion } from '@/lib/api/queries'
import { fieldStateProps } from '@/lib/form'
import { plural } from '@/lib/format'
import { useUndoableDelete } from '@/lib/undoable-delete'
import type { ClosetData } from '@/common/closet-data'
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/display'
import { moveWithin, SettingsRow } from './settings-row'

type Editing = { occasion?: Occasion; parentId?: string }

const occasionFormSchema = z.object({ name: OccasionInputSchema.shape.name, parentId: z.string() })
type OccasionFormValues = z.infer<typeof occasionFormSchema>

const bySortOrder = (a: Occasion, b: Occasion) =>
  a.sortOrder - b.sortOrder || a.name.localeCompare(b.name)

function OccasionForm({
  editing,
  data,
  nextSortOrder,
  onDone,
}: {
  editing: Editing
  data: ClosetData
  nextSortOrder: (parentId: string | undefined) => number
  onDone: () => void
}) {
  const saveOccasion = useSaveOccasion()
  const { occasion } = editing
  const hasChildren = occasion
    ? data.occasions.some((other) => other.parentId === occasion.id)
    : false
  const parentOptions = data.occasions
    .filter((other) => !other.parentId && other.id !== occasion?.id)
    .sort(bySortOrder)
    .map((other) => ({ value: other.id, label: other.name }))

  const { control, handleSubmit } = useForm<OccasionFormValues>({
    resolver: zodResolver(occasionFormSchema),
    defaultValues: { name: occasion?.name ?? '', parentId: editing.parentId ?? '' },
  })

  const submit = handleSubmit((values) => {
    const parentId = values.parentId || undefined
    const sortOrder =
      occasion && occasion.parentId === parentId ? occasion.sortOrder : nextSortOrder(parentId)
    const input: OccasionInput = { name: values.name, parentId, sortOrder }
    saveOccasion.mutate(
      { id: occasion?.id, input },
      {
        onSuccess: (saved) => {
          toast.success(occasion ? `Saved “${saved.name}”` : `Added “${saved.name}”`)
          onDone()
        },
      },
    )
  })

  return (
    <form id="occasion-form" noValidate onSubmit={(event) => void submit(event)}>
      <div className="flex flex-col gap-4">
        <Controller
          name="name"
          control={control}
          render={({ field, fieldState }) => (
            <Field label="Name" {...fieldStateProps(fieldState)}>
              <Input
                ref={field.ref}
                value={field.value}
                onValueChange={field.onChange}
                onBlur={field.onBlur}
                placeholder="e.g. Running"
                autoFocus
              />
            </Field>
          )}
        />
        <Controller
          name="parentId"
          control={control}
          render={({ field }) => (
            <Select
              label="Inside"
              options={parentOptions}
              clearable
              placeholder="Nothing (top level)"
              value={field.value || null}
              onValueChange={(parentId) => field.onChange(parentId ?? '')}
              inputRef={field.ref}
              onBlur={field.onBlur}
              disabled={hasChildren}
            />
          )}
        />
        {hasChildren && (
          <p className="text-xs text-muted-foreground">
            It has sub-occasions, so it stays at the top level (occasions nest one level deep).
          </p>
        )}
      </div>
    </form>
  )
}

export function OccasionSettings({ data }: { data: ClosetData }) {
  const saveOccasion = useSaveOccasion()
  const undoableDelete = useUndoableDelete()
  const [editing, setEditing] = useState<Editing | null>(null)

  const childrenOf = (parentId: string | undefined) =>
    data.occasions.filter((occasion) => occasion.parentId === parentId).sort(bySortOrder)
  const parents = childrenOf(undefined)

  const nextSortOrder = (parentId: string | undefined) =>
    Math.max(-1, ...childrenOf(parentId).map((occasion) => occasion.sortOrder)) + 1

  const usage = (occasion: Occasion) => {
    const items = data.items.filter((item) => item.occasionIds.includes(occasion.id)).length
    const outfits = data.outfits.filter((outfit) => outfit.occasionIds.includes(occasion.id)).length
    const children = childrenOf(occasion.id).length
    return { items, outfits, children }
  }

  const move = (list: Occasion[], index: number, offset: -1 | 1) => {
    moveWithin(list, index, offset).forEach((occasion, sortOrder) => {
      if (occasion.sortOrder === sortOrder) return
      const { id, ...input } = occasion
      saveOccasion.mutateAsync({ id, input: { ...input, sortOrder } }).catch(() => undefined)
    })
  }

  const row = (occasion: Occasion, list: Occasion[], index: number, nested: boolean) => {
    const used = usage(occasion)
    const uses = [
      used.items > 0 && plural(used.items, 'piece'),
      used.outfits > 0 && plural(used.outfits, 'outfit'),
    ].filter(Boolean)
    const blockers = [used.children > 0 && plural(used.children, 'sub-occasion'), ...uses].filter(
      Boolean,
    )
    return (
      <SettingsRow
        key={occasion.id}
        name={occasion.name}
        nested={nested}
        meta={uses.length > 0 ? uses.join(' · ') : undefined}
        canMoveUp={index > 0}
        canMoveDown={index < list.length - 1}
        onMove={(offset) => move(list, index, offset)}
        onEdit={() => setEditing({ occasion, parentId: occasion.parentId })}
        deleteBlockedReason={
          blockers.length > 0 ? `Still used by ${blockers.join(', ')}` : undefined
        }
        onDelete={() =>
          undoableDelete({
            id: occasion.id,
            path: `/occasions/${occasion.id}`,
            title: `Deleted “${occasion.name}”`,
            invalidate: [queryKeys.occasions],
          })
        }
      />
    )
  }

  return (
    <Card className="max-w-2xl">
      <CardHeader>
        <CardTitle>
          Occasions <span className="text-muted-foreground">· {data.occasions.length}</span>
        </CardTitle>
        <CardDescription>
          Filtering by a top-level occasion includes everything inside it.
        </CardDescription>
        <CardAction>
          <Button size="sm" icon={Plus} onClick={() => setEditing({})}>
            Add
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        <ul>
          {parents.flatMap((parent, index) => {
            const children = childrenOf(parent.id)
            return [
              row(parent, parents, index, false),
              ...children.map((child, childIndex) => row(child, children, childIndex, true)),
            ]
          })}
        </ul>
      </CardContent>

      <Dialog
        open={editing !== null}
        onOpenChange={(open) => {
          if (!open) setEditing(null)
        }}
      >
        {editing && (
          <DialogContent
            size="sm"
            title={editing.occasion ? 'Edit occasion' : 'New occasion'}
            footer={
              <>
                <Button variant="ghost" onClick={() => setEditing(null)}>
                  Cancel
                </Button>
                <Button type="submit" form="occasion-form" variant="primary">
                  {editing.occasion ? 'Save' : 'Add'}
                </Button>
              </>
            }
          >
            <OccasionForm
              key={editing.occasion?.id ?? 'new'}
              editing={editing}
              data={data}
              nextSortOrder={nextSortOrder}
              onDone={() => setEditing(null)}
            />
          </DialogContent>
        )}
      </Dialog>
    </Card>
  )
}
