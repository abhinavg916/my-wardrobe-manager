import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate } from '@tanstack/react-router'
import { Controller, useForm, useWatch } from 'react-hook-form'
import * as z from 'zod'
import { toLocalIsoDate } from '#shared/calendar/dates.ts'
import type { Trip, Weather } from '#shared/model/schema.ts'
import { IsoDateSchema, TripInputSchema, WEATHERS } from '#shared/model/schema.ts'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Field, FormGrid, Input, Textarea } from '@/components/ui/field'
import { Select } from '@/components/ui/select'
import { toast } from '@/components/ui/toast'
import { useSaveTrip } from '@/lib/api/queries'
import { fieldStateProps } from '@/lib/form'
import { plural } from '@/lib/format'
import { weatherLabels } from '@/common/labels'
import { tripInput, withDates } from './trip-edits'
import { tripDates } from './trip-utils'

const MAX_DAYS = 60

const tripFormSchema = z
  .object({
    name: TripInputSchema.shape.name,
    destination: TripInputSchema.shape.destination,
    climate: TripInputSchema.shape.climate,
    notes: TripInputSchema.shape.notes,
    start: IsoDateSchema,
    end: IsoDateSchema,
  })
  .refine((value) => value.end >= value.start, {
    path: ['end'],
    message: 'Ends before it starts',
  })
  .refine((value) => withDates([], value.start, value.end).length <= MAX_DAYS, {
    path: ['end'],
    message: `At most ${MAX_DAYS} days`,
  })

type TripFormValues = z.input<typeof tripFormSchema>

const climateOptions = WEATHERS.map((value: Weather) => ({
  value,
  label: weatherLabels[value],
}))

function defaultsOf(trip: Trip | undefined): TripFormValues {
  const today = toLocalIsoDate()
  const { start, end } = trip ? tripDates(trip) : { start: undefined, end: undefined }
  return {
    name: trip?.name ?? '',
    destination: trip?.destination,
    climate: trip?.climate,
    notes: trip?.notes,
    start: start ?? today,
    end: end ?? today,
  }
}

function TripForm({ trip, onDone }: { trip?: Trip; onDone: () => void }) {
  const navigate = useNavigate()
  const saveTrip = useSaveTrip()
  const { control, handleSubmit } = useForm<
    TripFormValues,
    unknown,
    z.output<typeof tripFormSchema>
  >({
    resolver: zodResolver(tripFormSchema),
    defaultValues: defaultsOf(trip),
  })
  const [start, end] = useWatch({ control, name: ['start', 'end'] })
  const dropped =
    trip && start && end && start <= end
      ? new Set(
          trip.days.filter((row) => row.date < start || row.date > end).map((row) => row.date),
        ).size
      : 0

  const submit = handleSubmit(({ start: from, end: to, ...fields }) => {
    const days = withDates(trip?.days ?? [], from, to)
    saveTrip.mutate(
      { id: trip?.id, input: { ...(trip ? tripInput(trip) : {}), ...fields, days } },
      {
        onSuccess: (saved) => {
          onDone()
          if (!trip) {
            toast.success(`Created “${saved.name}”`)
            void navigate({ to: '/trips/$tripId', params: { tripId: saved.id } })
            return
          }
          toast.undoable({
            tone: 'success',
            title: `Saved “${saved.name}”`,
            onUndo: () => saveTrip.mutate({ id: trip.id, input: tripInput(trip) }),
          })
        },
      },
    )
  })

  return (
    <form
      id="trip-form"
      noValidate
      onSubmit={(event) => void submit(event)}
      className="flex flex-col gap-5"
    >
      <FormGrid>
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
                placeholder="e.g. Goa, New Year"
                autoFocus={!trip}
              />
            </Field>
          )}
        />
        <Controller
          name="destination"
          control={control}
          render={({ field, fieldState }) => (
            <Field label="Destination" {...fieldStateProps(fieldState)}>
              <Input
                ref={field.ref}
                value={field.value ?? ''}
                onValueChange={field.onChange}
                onBlur={field.onBlur}
                placeholder="e.g. North Goa"
              />
            </Field>
          )}
        />
        <Controller
          name="start"
          control={control}
          render={({ field, fieldState }) => (
            <Field label="From" {...fieldStateProps(fieldState)}>
              <Input
                ref={field.ref}
                type="date"
                value={field.value}
                onValueChange={field.onChange}
                onBlur={field.onBlur}
              />
            </Field>
          )}
        />
        <Controller
          name="end"
          control={control}
          render={({ field, fieldState }) => (
            <Field
              label="To"
              {...fieldStateProps(fieldState)}
              description={dropped > 0 ? `Removes ${plural(dropped, 'planned day')}` : undefined}
            >
              <Input
                ref={field.ref}
                type="date"
                value={field.value}
                onValueChange={field.onChange}
                onBlur={field.onBlur}
              />
            </Field>
          )}
        />
        <Controller
          name="climate"
          control={control}
          render={({ field }) => (
            <Select
              label="Weather to dress for"
              options={climateOptions}
              value={field.value ?? null}
              onValueChange={(value) => field.onChange(value ?? undefined)}
              inputRef={field.ref}
              onBlur={field.onBlur}
              placeholder="By the season"
              clearable
            />
          )}
        />
      </FormGrid>
      <Controller
        name="notes"
        control={control}
        render={({ field, fieldState }) => (
          <Field label="Notes" {...fieldStateProps(fieldState)}>
            <Textarea
              ref={field.ref}
              value={field.value ?? ''}
              onValueChange={field.onChange}
              onBlur={field.onBlur}
              rows={3}
              placeholder="Where you're staying, what's planned"
            />
          </Field>
        )}
      />
    </form>
  )
}

export function TripDialog({
  open,
  trip,
  onOpenChange,
}: {
  open: boolean
  trip?: Trip
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && (
        <DialogContent
          size="lg"
          title={trip ? `Edit ${trip.name}` : 'New trip'}
          footer={
            <>
              <Button variant="ghost" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" form="trip-form" variant="primary">
                {trip ? 'Save' : 'Create trip'}
              </Button>
            </>
          }
        >
          <TripForm key={trip?.id ?? 'new'} trip={trip} onDone={() => onOpenChange(false)} />
        </DialogContent>
      )}
    </Dialog>
  )
}
