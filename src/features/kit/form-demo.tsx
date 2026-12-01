import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import * as z from 'zod'
import { FITS, WeatherSchema, FitSchema } from '#shared/model/schema.ts'
import { Button } from '@/components/ui/button'
import { ChipGroup, ChoiceChips, Switch } from '@/components/ui/choice'
import { Combobox, MultiCombobox } from '@/components/ui/combobox'
import { Field, FormGrid, Input, Textarea } from '@/components/ui/field'
import { NumberField } from '@/components/ui/number-field'
import type { Option } from '@/components/ui/option'
import { Select } from '@/components/ui/select'
import { toast } from '@/components/ui/toast'
import { fieldStateProps } from '@/lib/form'

const demoSchema = z.object({
  name: z.string().trim().min(1, 'Give it a name'),
  categoryId: z
    .string()
    .nullable()
    .refine((value) => value !== null, 'Pick a category'),
  brandId: z.string().nullable(),
  price: z.number().nonnegative().nullable(),
  quantity: z.int().min(1),
  weather: z.array(WeatherSchema),
  fit: FitSchema.nullable(),
  tags: z.array(z.string()),
  notes: z.string(),
  wishlist: z.boolean(),
})

type DemoInput = z.input<typeof demoSchema>
type DemoOutput = z.output<typeof demoSchema>

const categories: Option[] = [
  { value: 'tees', label: 'T-shirts' },
  { value: 'shirts', label: 'Shirts' },
  { value: 'jeans', label: 'Jeans' },
  { value: 'sneakers', label: 'Sneakers' },
]

const weatherOptions: Option<z.infer<typeof WeatherSchema>>[] = [
  { value: 'hot', label: 'Hot' },
  { value: 'mild', label: 'Mild' },
  { value: 'cold', label: 'Cold' },
  { value: 'rainy', label: 'Rainy' },
]

const fitOptions = FITS.map((fit) => ({ value: fit, label: fit[0]!.toUpperCase() + fit.slice(1) }))

const tagSuggestions: Option[] = ['premium', 'comfort', 'linen', 'summer'].map((tag) => ({
  value: tag,
  label: tag,
}))

export function FormDemo() {
  const [brands, setBrands] = useState<Option[]>([
    { value: 'zara', label: 'Zara' },
    { value: 'uniqlo', label: 'Uniqlo' },
    { value: 'snitch', label: 'Snitch' },
  ])

  const { control, handleSubmit, setValue, reset } = useForm<DemoInput, unknown, DemoOutput>({
    resolver: zodResolver(demoSchema),
    defaultValues: {
      name: '',
      categoryId: null,
      brandId: null,
      price: null,
      quantity: 1,
      weather: [],
      fit: null,
      tags: [],
      notes: '',
      wishlist: false,
    },
  })

  const submit = handleSubmit((values) => {
    toast.success('Valid', { description: JSON.stringify(values).slice(0, 120) })
    reset()
  })

  return (
    <form noValidate onSubmit={(event) => void submit(event)} className="flex flex-col gap-4">
      <Controller
        name="name"
        control={control}
        render={({ field, fieldState }) => (
          <Field label="Name" {...fieldStateProps(fieldState)}>
            <Input
              ref={field.ref}
              name={field.name}
              value={field.value}
              onValueChange={field.onChange}
              onBlur={field.onBlur}
              placeholder="e.g. Black tee"
            />
          </Field>
        )}
      />

      <FormGrid>
        <Controller
          name="categoryId"
          control={control}
          render={({ field, fieldState }) => (
            <Field {...fieldStateProps(fieldState)}>
              <Select
                label="Category"
                options={categories}
                value={field.value}
                onValueChange={field.onChange}
                inputRef={field.ref}
                onBlur={field.onBlur}
                placeholder="Choose…"
              />
            </Field>
          )}
        />
        <Controller
          name="brandId"
          control={control}
          render={({ field, fieldState }) => (
            <Field label="Brand" optional {...fieldStateProps(fieldState)}>
              <Combobox
                options={brands}
                value={field.value}
                onValueChange={field.onChange}
                onCreate={(text) => {
                  const created = { value: text.toLowerCase(), label: text }
                  setBrands((current) => [...current, created])
                  setValue('brandId', created.value, { shouldDirty: true })
                }}
                ref={field.ref}
                onBlur={field.onBlur}
                placeholder="Type to search or add"
              />
            </Field>
          )}
        />
        <Controller
          name="price"
          control={control}
          render={({ field, fieldState }) => (
            <Field label="Price" optional {...fieldStateProps(fieldState)}>
              <NumberField
                value={field.value}
                onValueChange={field.onChange}
                ref={field.ref}
                onBlur={field.onBlur}
                min={0}
                format={{ style: 'currency', currency: 'INR', maximumFractionDigits: 0 }}
                locale="en-IN"
                placeholder="₹"
              />
            </Field>
          )}
        />
        <Controller
          name="quantity"
          control={control}
          render={({ field, fieldState }) => (
            <Field label="Quantity" {...fieldStateProps(fieldState)}>
              <NumberField
                steppers
                value={field.value}
                onValueChange={(next) => field.onChange(next ?? 1)}
                ref={field.ref}
                onBlur={field.onBlur}
                min={1}
                max={99}
              />
            </Field>
          )}
        />
      </FormGrid>

      <Controller
        name="weather"
        control={control}
        render={({ field, fieldState }) => (
          <Field label="Weather" {...fieldStateProps(fieldState)}>
            <ChipGroup
              aria-label="Weather"
              options={weatherOptions}
              value={field.value}
              onValueChange={field.onChange}
            />
          </Field>
        )}
      />

      <Controller
        name="fit"
        control={control}
        render={({ field, fieldState }) => (
          <Field label="Fit" optional {...fieldStateProps(fieldState)}>
            <ChoiceChips
              aria-label="Fit"
              options={fitOptions}
              value={field.value}
              onValueChange={field.onChange}
            />
          </Field>
        )}
      />

      <Controller
        name="tags"
        control={control}
        render={({ field, fieldState }) => (
          <Field
            label="Tags"
            optional
            description="Pick or type new ones"
            {...fieldStateProps(fieldState)}
          >
            <MultiCombobox
              options={tagSuggestions}
              value={field.value}
              onValueChange={field.onChange}
              onCreate={(text) => field.onChange([...field.value, text.toLowerCase()])}
              ref={field.ref}
              onBlur={field.onBlur}
              placeholder="e.g. summer"
            />
          </Field>
        )}
      />

      <Controller
        name="notes"
        control={control}
        render={({ field, fieldState }) => (
          <Field label="Notes" optional {...fieldStateProps(fieldState)}>
            <Textarea
              ref={field.ref}
              name={field.name}
              value={field.value}
              onValueChange={field.onChange}
              onBlur={field.onBlur}
              placeholder="Pairs well with…"
            />
          </Field>
        )}
      />

      <Controller
        name="wishlist"
        control={control}
        render={({ field }) => (
          <Switch
            label="On my wishlist"
            checked={field.value}
            onCheckedChange={field.onChange}
            inputRef={field.ref}
            onBlur={field.onBlur}
          />
        )}
      />

      <div className="flex justify-end gap-2">
        <Button variant="ghost" type="button" onClick={() => reset()}>
          Reset
        </Button>
        <Button variant="primary" type="submit">
          Save
        </Button>
      </div>
    </form>
  )
}
