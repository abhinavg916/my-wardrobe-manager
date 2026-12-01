import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import type { WearLog, WearLogInput, WearLogInputData } from '#shared/model/schema.ts'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Field } from '@/components/ui/field'
import { toast } from '@/components/ui/toast'
import { useSaveWearLog } from '@/lib/api/queries'
import { fieldStateProps } from '@/lib/form'
import { plural } from '@/lib/format'
import { ItemPicker } from '../items/item-picker'
import type { ClosetData } from '../items/use-closet-data'
import { logCandidates, logFormSchema } from './log-utils'
import { WearDateInput } from './wear-date-input'

function WearLogForm({
  log,
  data,
  onDone,
}: {
  log: WearLog
  data: ClosetData
  onDone: () => void
}) {
  const saveWearLog = useSaveWearLog()
  const { control, handleSubmit, setValue, formState } = useForm<
    WearLogInput,
    unknown,
    WearLogInputData
  >({
    resolver: zodResolver(logFormSchema),
    defaultValues: { date: log.date, itemIds: log.itemIds, outfitId: log.outfitId ?? '' },
  })
  const itemIds = useWatch({ control, name: 'itemIds' })
  const candidates = useMemo(() => logCandidates(data, log.itemIds), [data, log.itemIds])

  const toggle = (id: string) =>
    setValue(
      'itemIds',
      itemIds.includes(id) ? itemIds.filter((other) => other !== id) : [...itemIds, id],
      { shouldDirty: true, shouldValidate: formState.isSubmitted },
    )

  const submit = handleSubmit((input) =>
    saveWearLog.mutate(
      { id: log.id, input },
      {
        onSuccess: () => {
          toast.success('Wear updated')
          onDone()
        },
      },
    ),
  )

  return (
    <form id="wear-log-form" noValidate onSubmit={(event) => void submit(event)}>
      <div className="flex flex-col gap-6">
        <Controller
          name="date"
          control={control}
          render={({ field, fieldState }) => (
            <Field label="When" {...fieldStateProps(fieldState)}>
              <WearDateInput
                ref={field.ref}
                value={field.value}
                onValueChange={field.onChange}
                onBlur={field.onBlur}
              />
            </Field>
          )}
        />
        <div className="flex flex-col gap-3">
          <p className="label-caps">
            Pieces{' '}
            <span className="text-fg-muted">
              · {plural(itemIds.length, 'selected', 'selected')}
            </span>
          </p>
          {formState.errors.itemIds?.message && (
            <p className="text-xs text-danger">{formState.errors.itemIds.message}</p>
          )}
          <ItemPicker data={data} candidates={candidates} selected={itemIds} onToggle={toggle} />
        </div>
      </div>
    </form>
  )
}

export function WearLogDialog({
  log,
  data,
  onOpenChange,
}: {
  log: WearLog | null
  data: ClosetData
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Dialog open={log !== null} onOpenChange={onOpenChange}>
      {log && (
        <DialogContent
          size="lg"
          title="Edit wear"
          footer={
            <>
              <Button variant="ghost" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" form="wear-log-form" variant="primary">
                Save
              </Button>
            </>
          }
        >
          <WearLogForm key={log.id} log={log} data={data} onDone={() => onOpenChange(false)} />
        </DialogContent>
      )}
    </Dialog>
  )
}
