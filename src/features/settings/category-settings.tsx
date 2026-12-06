import { zodResolver } from '@hookform/resolvers/zod'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import type { Category, CategoryGroup, CategoryInput } from '#shared/model/schema.ts'
import { CATEGORY_GROUPS, CategoryInputSchema } from '#shared/model/schema.ts'
import { sortCategories } from '#shared/stats/wear-stats.ts'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Field, Input } from '@/components/ui/field'
import { Select } from '@/components/ui/select'
import { toast } from '@/components/ui/toast'
import { queryKeys, useSaveCategory } from '@/lib/api/queries'
import { fieldStateProps } from '@/lib/form'
import { plural } from '@/lib/format'
import { useUndoableDelete } from '@/lib/undoable-delete'
import { groupLabels, toOptions } from '@/common/labels'
import type { ClosetData } from '@/common/closet-data'
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/components/ui/display'
import { moveWithin, SettingsRow } from './settings-row'

type Editing = { category?: Category; group: CategoryGroup }

type CategoryFormValues = { name: string; group: CategoryGroup }

function CategoryForm({
  editing,
  nextSortOrder,
  onDone,
}: {
  editing: Editing
  nextSortOrder: (group: CategoryGroup) => number
  onDone: () => void
}) {
  const saveCategory = useSaveCategory()
  const { control, handleSubmit } = useForm<CategoryFormValues>({
    resolver: zodResolver(CategoryInputSchema.pick({ name: true, group: true })),
    defaultValues: { name: editing.category?.name ?? '', group: editing.group },
  })

  const submit = handleSubmit((values) => {
    const { category } = editing
    const sortOrder =
      category && category.group === values.group ? category.sortOrder : nextSortOrder(values.group)
    const input: CategoryInput = { ...values, sortOrder }
    saveCategory.mutate(
      { id: category?.id, input },
      {
        onSuccess: (saved) => {
          toast.success(category ? `Saved “${saved.name}”` : `Added “${saved.name}”`)
          onDone()
        },
      },
    )
  })

  return (
    <form id="category-form" noValidate onSubmit={(event) => void submit(event)}>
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
                placeholder="e.g. Overshirts"
                autoFocus
              />
            </Field>
          )}
        />
        <Controller
          name="group"
          control={control}
          render={({ field }) => (
            <Select
              label="Group"
              options={toOptions(CATEGORY_GROUPS, groupLabels)}
              value={field.value}
              onValueChange={(group) => {
                if (group) field.onChange(group)
              }}
              inputRef={field.ref}
              onBlur={field.onBlur}
            />
          )}
        />
      </div>
    </form>
  )
}

export function CategorySettings({ data }: { data: ClosetData }) {
  const saveCategory = useSaveCategory()
  const undoableDelete = useUndoableDelete()
  const [editing, setEditing] = useState<Editing | null>(null)

  const usage = new Map<string, number>()
  for (const item of data.items) usage.set(item.categoryId, (usage.get(item.categoryId) ?? 0) + 1)

  const byGroup = (group: CategoryGroup) =>
    sortCategories(data.categories.filter((category) => category.group === group))

  const nextSortOrder = (group: CategoryGroup) =>
    Math.max(-1, ...byGroup(group).map((category) => category.sortOrder)) + 1

  const move = (list: Category[], index: number, offset: -1 | 1) => {
    const next = moveWithin(list, index, offset)
    next.forEach((category, sortOrder) => {
      if (category.sortOrder === sortOrder) return
      const { id, ...input } = category
      saveCategory.mutateAsync({ id, input: { ...input, sortOrder } }).catch(() => undefined)
    })
  }

  return (
    <div className="grid grid-cols-2 items-start gap-4">
      {CATEGORY_GROUPS.map((group) => {
        const categories = byGroup(group)
        return (
          <Card key={group}>
            <CardHeader>
              <CardTitle>
                {groupLabels[group]}{' '}
                <span className="text-muted-foreground">· {categories.length}</span>
              </CardTitle>
              <CardAction>
                <Button size="sm" icon={Plus} onClick={() => setEditing({ group })}>
                  Add
                </Button>
              </CardAction>
            </CardHeader>
            <CardContent>
              {categories.length === 0 ? (
                <p className="text-muted-foreground">No categories.</p>
              ) : (
                <ul>
                  {categories.map((category, index) => {
                    const used = usage.get(category.id) ?? 0
                    return (
                      <SettingsRow
                        key={category.id}
                        name={category.name}
                        meta={used > 0 ? used : undefined}
                        canMoveUp={index > 0}
                        canMoveDown={index < categories.length - 1}
                        onMove={(offset) => move(categories, index, offset)}
                        onEdit={() => setEditing({ category, group })}
                        deleteBlockedReason={
                          used > 0
                            ? `Used by ${plural(used, 'piece')}. Move them to another category first.`
                            : undefined
                        }
                        onDelete={() =>
                          undoableDelete({
                            id: category.id,
                            path: `/categories/${category.id}`,
                            title: `Deleted “${category.name}”`,
                            invalidate: [queryKeys.categories],
                          })
                        }
                      />
                    )
                  })}
                </ul>
              )}
            </CardContent>
          </Card>
        )
      })}

      <Dialog
        open={editing !== null}
        onOpenChange={(open) => {
          if (!open) setEditing(null)
        }}
      >
        {editing && (
          <DialogContent
            size="sm"
            title={editing.category ? 'Edit category' : 'New category'}
            footer={
              <>
                <Button variant="ghost" onClick={() => setEditing(null)}>
                  Cancel
                </Button>
                <Button type="submit" form="category-form" variant="primary">
                  {editing.category ? 'Save' : 'Add'}
                </Button>
              </>
            }
          >
            <CategoryForm
              key={editing.category?.id ?? editing.group}
              editing={editing}
              nextSortOrder={nextSortOrder}
              onDone={() => setEditing(null)}
            />
          </DialogContent>
        )}
      </Dialog>
    </div>
  )
}
