import { zodResolver } from '@hookform/resolvers/zod'
import { Plus, X } from 'lucide-react'
import type { Control } from 'react-hook-form'
import { Controller, useFieldArray, useForm } from 'react-hook-form'
import * as z from 'zod'
import type { Trip } from '#shared/model/schema.ts'
import { TripDaySchema } from '#shared/model/schema.ts'
import { Button, IconButton } from '@/components/ui/button'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Field, FormGrid, Input, Textarea } from '@/components/ui/field'
import { fieldStateProps } from '@/lib/form'
import { formatShortDate, formatWeekday } from '@/lib/format'
import { replaceDate, useChangeTrip } from './trip-edits'

const dayFormSchema = z.object({ rows: z.array(TripDaySchema).min(1) })
type DayFormValues = z.input<typeof dayFormSchema>
type DayFormOutput = z.output<typeof dayFormSchema>

function LookLabels({ control, row }: { control: Control<DayFormValues>; row: number }) {
  const looks = useFieldArray({ control, name: `rows.${row}.looks` })
  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-medium">Looks</span>
      {looks.fields.map((look, index) => (
        <div key={look.id} className="flex items-start gap-2">
          <Controller
            name={`rows.${row}.looks.${index}.label`}
            control={control}
            render={({ field, fieldState }) => (
              <div className="flex-1">
                <Field {...fieldStateProps(fieldState)}>
                  <Input
                    aria-label={`Look ${index + 1}`}
                    ref={field.ref}
                    value={field.value}
                    onValueChange={field.onChange}
                    onBlur={field.onBlur}
                    placeholder="e.g. Beach, Dinner"
                  />
                </Field>
              </div>
            )}
          />
          <IconButton
            icon={X}
            variant="ghost"
            label="Remove this look"
            onClick={() => looks.remove(index)}
          />
        </div>
      ))}
      <div>
        <Button size="sm" variant="ghost" icon={Plus} onClick={() => looks.append({ label: '' })}>
          Add look
        </Button>
      </div>
    </div>
  )
}

function DayForm({ trip, date, onDone }: { trip: Trip; date: string; onDone: () => void }) {
  const changeTrip = useChangeTrip()
  const { control, handleSubmit } = useForm<DayFormValues, unknown, DayFormOutput>({
    resolver: zodResolver(dayFormSchema),
    defaultValues: { rows: trip.days.filter((row) => row.date === date) },
  })
  const rows = useFieldArray({ control, name: 'rows' })

  const submit = handleSubmit((values) => {
    changeTrip(
      trip,
      replaceDate(trip.days, date, values.rows),
      `Saved ${formatWeekday(date)} ${formatShortDate(date)}`,
    )
    onDone()
  })

  return (
    <form
      id="day-form"
      noValidate
      onSubmit={(event) => void submit(event)}
      className="flex flex-col gap-6"
    >
      {rows.fields.map((row, index) => (
        <section
          key={row.id}
          className="flex flex-col gap-5 border-t pt-5 first-of-type:border-t-0 first-of-type:pt-0"
        >
          <FormGrid className="grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-start">
            <Controller
              name={`rows.${index}.label`}
              control={control}
              render={({ field, fieldState }) => (
                <Field label="Part of the day" {...fieldStateProps(fieldState)}>
                  <Input
                    ref={field.ref}
                    value={field.value ?? ''}
                    onValueChange={field.onChange}
                    onBlur={field.onBlur}
                    placeholder="All day"
                  />
                </Field>
              )}
            />
            <Controller
              name={`rows.${index}.dressCode`}
              control={control}
              render={({ field, fieldState }) => (
                <Field label="Dress code" {...fieldStateProps(fieldState)}>
                  <Input
                    ref={field.ref}
                    value={field.value ?? ''}
                    onValueChange={field.onChange}
                    onBlur={field.onBlur}
                    placeholder="e.g. Smart casual"
                  />
                </Field>
              )}
            />
            <div className="pt-6">
              <IconButton
                icon={X}
                variant="ghost"
                label="Remove this part of the day"
                disabled={rows.fields.length === 1}
                onClick={() => rows.remove(index)}
              />
            </div>
          </FormGrid>
          <Controller
            name={`rows.${index}.places`}
            control={control}
            render={({ field, fieldState }) => (
              <Field label="Places" {...fieldStateProps(fieldState)}>
                <Textarea
                  ref={field.ref}
                  value={field.value ?? ''}
                  onValueChange={field.onChange}
                  onBlur={field.onBlur}
                  rows={2}
                  placeholder="e.g. Anjuna beach, Thalassa for dinner"
                />
              </Field>
            )}
          />
          <Controller
            name={`rows.${index}.vibe`}
            control={control}
            render={({ field, fieldState }) => (
              <Field label="Vibe" {...fieldStateProps(fieldState)}>
                <Input
                  ref={field.ref}
                  value={field.value ?? ''}
                  onValueChange={field.onChange}
                  onBlur={field.onBlur}
                  placeholder="e.g. Relaxed, sunset drinks"
                />
              </Field>
            )}
          />
          <LookLabels control={control} row={index} />
        </section>
      ))}
      <div className="border-t pt-5">
        <Button
          size="sm"
          icon={Plus}
          onClick={() => rows.append({ date, label: 'Night', looks: [{ label: 'Night' }] })}
        >
          Add a part of the day
        </Button>
      </div>
    </form>
  )
}

export function DayDialog({
  open,
  trip,
  date,
  onOpenChange,
}: {
  open: boolean
  trip: Trip
  date: string
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && (
        <DialogContent
          size="lg"
          title={`Edit ${formatWeekday(date)} ${formatShortDate(date)}`}
          footer={
            <>
              <Button variant="ghost" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" form="day-form" variant="primary">
                Save
              </Button>
            </>
          }
        >
          <DayForm
            key={`${trip.id}-${date}`}
            trip={trip}
            date={date}
            onDone={() => onOpenChange(false)}
          />
        </DialogContent>
      )}
    </Dialog>
  )
}
