import { zodResolver } from '@hookform/resolvers/zod'
import { ImagePlus, Plus, X } from 'lucide-react'
import { useRef, useState } from 'react'
import { Controller, useFieldArray, useForm, useWatch } from 'react-hook-form'
import * as z from 'zod'
import type { Brand } from '#shared/model/schema.ts'
import { BrandInputSchema, BrandStrengthSchema } from '#shared/model/schema.ts'
import { Button, IconButton } from '@/components/ui/button'
import { ChoiceChips } from '@/components/ui/choice'
import { Combobox } from '@/components/ui/combobox'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Spinner } from '@/components/ui/display'
import { Field, Input, Textarea } from '@/components/ui/field'
import { toast } from '@/components/ui/toast'
import { errorMessage, uploadImage } from '@/lib/api/client'
import { useSaveBrand } from '@/lib/api/queries'
import { fieldStateProps } from '@/lib/form'
import { useClosetData } from '@/common/closet-data'
import { coreOptions, priceBandOptions, rankOptions, SEGMENTS, segmentsIn } from './brand-labels'
import { BrandLogo } from './brand-logo'

const brandFormSchema = BrandInputSchema.extend({
  knownFor: z.array(BrandStrengthSchema).max(30),
})
type BrandFormValues = z.input<typeof brandFormSchema>

function defaultsOf(brand: Brand | undefined): BrandFormValues {
  return {
    name: brand?.name ?? '',
    rank: brand?.rank,
    priceBand: brand?.priceBand,
    core: brand?.core,
    website: brand?.website ?? '',
    notes: brand?.notes ?? '',
    logoId: brand?.logoId,
    knownFor:
      brand?.knownFor.map((strength) => ({
        segment: strength.segment,
        specialty: strength.specialty ?? '',
      })) ?? [],
  }
}

function LogoField({
  name,
  value,
  onChange,
}: {
  name: string
  value: string | undefined
  onChange: (id: string | undefined) => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)

  const upload = (file: File | undefined) => {
    if (!file?.type.startsWith('image/')) return
    setUploading(true)
    uploadImage(file, 'logo')
      .then(onChange)
      .catch((error: unknown) =>
        toast.error('Could not upload the logo', { description: errorMessage(error) }),
      )
      .finally(() => setUploading(false))
  }

  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-medium">Logo</p>
      <div className="flex items-center gap-4">
        <BrandLogo brand={{ name, logoId: value }} className="size-16 text-sm" />
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(event) => {
            upload(event.target.files?.[0])
            event.target.value = ''
          }}
        />
        <Button
          size="sm"
          variant="ghost"
          icon={ImagePlus}
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
        >
          {value ? 'Replace' : 'Upload a square logo'}
        </Button>
        {value && (
          <Button size="sm" variant="ghost" icon={X} onClick={() => onChange(undefined)}>
            Remove
          </Button>
        )}
        {uploading && <Spinner size={16} />}
      </div>
    </div>
  )
}

function BrandForm({ brand, onDone }: { brand?: Brand; onDone: (saved: Brand) => void }) {
  const saveBrand = useSaveBrand()
  const { brands } = useClosetData()
  const segments = [...new Set([...SEGMENTS, ...segmentsIn(brands)])]
  const { control, handleSubmit } = useForm<
    BrandFormValues,
    unknown,
    z.output<typeof brandFormSchema>
  >({
    resolver: zodResolver(brandFormSchema),
    defaultValues: defaultsOf(brand),
  })
  const strengths = useFieldArray({ control, name: 'knownFor' })
  const name = useWatch({ control, name: 'name' })

  const submit = handleSubmit((input) =>
    saveBrand.mutate(
      { id: brand?.id, input },
      {
        onSuccess: (saved) => {
          toast.success(brand ? `Saved “${saved.name}”` : `Added “${saved.name}”`)
          onDone(saved)
        },
      },
    ),
  )

  return (
    <form id="brand-form" noValidate onSubmit={(event) => void submit(event)}>
      <div className="flex flex-col gap-5">
        <div className="grid grid-cols-2 gap-x-5">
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
                  placeholder="e.g. Uniqlo"
                  autoFocus={!brand}
                />
              </Field>
            )}
          />
          <Controller
            name="website"
            control={control}
            render={({ field, fieldState }) => (
              <Field label="Website" {...fieldStateProps(fieldState)}>
                <Input
                  ref={field.ref}
                  type="url"
                  value={field.value ?? ''}
                  onValueChange={field.onChange}
                  onBlur={field.onBlur}
                  placeholder="https://…"
                />
              </Field>
            )}
          />
        </div>

        <Controller
          name="logoId"
          control={control}
          render={({ field }) => (
            <LogoField name={name} value={field.value} onChange={field.onChange} />
          )}
        />

        <div className="grid grid-cols-[auto_1fr] gap-x-10">
          <Controller
            name="rank"
            control={control}
            render={({ field, fieldState }) => (
              <Field label="Tier" {...fieldStateProps(fieldState)}>
                <ChoiceChips
                  aria-label="Tier"
                  options={rankOptions}
                  value={field.value ?? null}
                  onValueChange={(next) => field.onChange(next ?? undefined)}
                />
              </Field>
            )}
          />
          <Controller
            name="priceBand"
            control={control}
            render={({ field, fieldState }) => (
              <Field label="Price band" {...fieldStateProps(fieldState)}>
                <ChoiceChips
                  aria-label="Price band"
                  options={priceBandOptions}
                  value={field.value ?? null}
                  onValueChange={(next) => field.onChange(next ?? undefined)}
                />
              </Field>
            )}
          />
        </div>

        <Controller
          name="core"
          control={control}
          render={({ field, fieldState }) => (
            <Field label="Core" {...fieldStateProps(fieldState)}>
              <ChoiceChips
                aria-label="Core"
                options={coreOptions}
                value={field.value ?? null}
                onValueChange={(next) => field.onChange(next ?? undefined)}
              />
            </Field>
          )}
        />

        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium">Known for</p>
          <p className="text-xs text-muted-foreground">
            What you&apos;d go to this brand for: a segment, and what it&apos;s best at there.
          </p>
          {strengths.fields.map((row, index) => (
            <div key={row.id} className="grid grid-cols-[1fr_1fr_auto] items-start gap-2">
              <Controller
                name={`knownFor.${index}.segment`}
                control={control}
                render={({ field, fieldState }) => (
                  <Field {...fieldStateProps(fieldState)}>
                    <Combobox
                      ref={field.ref}
                      options={[...new Set([...segments, field.value].filter(Boolean))].map(
                        (segment) => ({ value: segment, label: segment }),
                      )}
                      value={field.value || null}
                      onValueChange={(next) => field.onChange(next ?? '')}
                      onCreate={field.onChange}
                      onBlur={field.onBlur}
                      placeholder="Segment, e.g. Basics"
                    />
                  </Field>
                )}
              />
              <Controller
                name={`knownFor.${index}.specialty`}
                control={control}
                render={({ field, fieldState }) => (
                  <Field {...fieldStateProps(fieldState)}>
                    <Input
                      ref={field.ref}
                      value={field.value ?? ''}
                      onValueChange={field.onChange}
                      onBlur={field.onBlur}
                      placeholder="Best at, e.g. Supima tees"
                      aria-label="Specialty"
                    />
                  </Field>
                )}
              />
              <IconButton icon={X} label="Remove" onClick={() => strengths.remove(index)} />
            </div>
          ))}
          <div>
            <Button
              size="sm"
              variant="ghost"
              icon={Plus}
              onClick={() => strengths.append({ segment: '', specialty: '' })}
            >
              Add a strength
            </Button>
          </div>
        </div>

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
                placeholder="Sizing, stores, sale seasons…"
                rows={3}
              />
            </Field>
          )}
        />
      </div>
    </form>
  )
}

export function BrandDialog({
  open,
  brand,
  onOpenChange,
}: {
  open: boolean
  brand?: Brand
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && (
        <DialogContent
          size="lg"
          title={brand ? `Edit ${brand.name}` : 'New brand'}
          footer={
            <>
              <Button variant="ghost" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" form="brand-form" variant="primary">
                {brand ? 'Save' : 'Add brand'}
              </Button>
            </>
          }
        >
          <BrandForm key={brand?.id ?? 'new'} brand={brand} onDone={() => onOpenChange(false)} />
        </DialogContent>
      )}
    </Dialog>
  )
}
