import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { ChevronDown, Send } from 'lucide-react'
import type { ReactNode } from 'react'
import { useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import type * as z from 'zod'
import { TEXTILE_TRAITS, TEXTILES } from '#shared/fabrics/taxonomy.ts'
import type { RequestRetailer } from '#shared/model/schema.ts'
import {
  COLOR_FAMILIES,
  FITS,
  ItemRequestInputSchema,
  PATTERNS,
  SEASONS,
  SLEEVES,
  TIERS,
} from '#shared/model/schema.ts'
import { buildRequestPrompt } from '#shared/requests/prompt.ts'
import { Button } from '@/components/ui/button'
import { ChipGroup, ChoiceChips } from '@/components/ui/choice'
import { MultiCombobox } from '@/components/ui/combobox'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Field, FormGrid, Textarea } from '@/components/ui/field'
import { NumberField } from '@/components/ui/number-field'
import { Select } from '@/components/ui/select'
import { toast } from '@/components/ui/toast'
import { profileQuery, useCreateRequest } from '@/lib/api/queries'
import { cn } from '@/lib/utils'
import { fieldStateProps } from '@/lib/form'
import type { ClosetData } from './closet-data'
import { Swatch } from './colors'
import {
  colorFamilyLabels,
  fitLabels,
  patternLabels,
  seasonLabels,
  sleeveLabels,
  tierLabels,
  toOptions,
} from './labels'
import { brandOptions, categoryOptions, occasionOptions } from './options'

type RequestValues = z.input<typeof ItemRequestInputSchema>
type RequestOutput = z.output<typeof ItemRequestInputSchema>

const retailerLabels: Record<RequestRetailer, string> = {
  brand: 'Brand site',
  myntra: 'Myntra',
  amazon: 'Amazon',
  flipkart: 'Flipkart',
  ajio: 'AJIO',
}

const countOptions = ['3', '4', '6', '8'].map((value) => ({ value, label: value }))

const emptyValues: RequestValues = { text: '', filters: { count: 4 } }

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4 border-t border-border pt-5">
      <h3 className="text-sm font-medium text-muted-foreground">{title}</h3>
      {children}
    </section>
  )
}

function RequestForm({ data, onDone }: { data: ClosetData; onDone: () => void }) {
  const navigate = useNavigate()
  const createRequest = useCreateRequest()
  const profile = useQuery(profileQuery)
  const [more, setMore] = useState(false)

  const { control, handleSubmit } = useForm<RequestValues, unknown, RequestOutput>({
    resolver: zodResolver(ItemRequestInputSchema),
    defaultValues: emptyValues,
  })
  const values = useWatch({ control }) as RequestValues
  const preview = (() => {
    const parsed = ItemRequestInputSchema.safeParse({ ...values, text: values.text || '…' })
    return parsed.success ? buildRequestPrompt(parsed.data, { ...data, profile: profile.data }) : ''
  })()

  const submit = handleSubmit(async (input) => {
    const request = await createRequest.mutateAsync(input)
    toast.success('Request sent to Claude', {
      description: 'Research takes a few minutes. The results wait for your review.',
    })
    onDone()
    void navigate({ to: '/requests/$requestId', params: { requestId: request.id } })
  })

  const textileOptions = TEXTILES.map((id) => ({ value: id, label: TEXTILE_TRAITS[id].label }))
  const itemOptions = data.items
    .filter((item) => item.status !== 'retired')
    .map((item) => ({
      value: item.id,
      label: item.status === 'wishlist' ? `${item.name} (wishlist)` : item.name,
    }))
    .sort((a, b) => a.label.localeCompare(b.label))

  return (
    <form
      id="request-form"
      noValidate
      onSubmit={(event) => void submit(event)}
      className="flex flex-col gap-6"
    >
      <Controller
        name="text"
        control={control}
        render={({ field, fieldState }) => (
          <Field label="What are you looking for?" {...fieldStateProps(fieldState)}>
            <Textarea
              ref={field.ref}
              value={field.value}
              onValueChange={field.onChange}
              onBlur={field.onBlur}
              placeholder="A navy linen shirt for Goa evenings that works with my black chinos"
              rows={3}
              autoFocus
            />
          </Field>
        )}
      />

      <Section title="The piece">
        <FormGrid>
          <Controller
            name="filters.categoryId"
            control={control}
            render={({ field }) => (
              <div>
                <Select
                  label="Piece"
                  options={categoryOptions(data)}
                  value={field.value ?? null}
                  onValueChange={(next) => field.onChange(next ?? undefined)}
                  inputRef={field.ref}
                  placeholder="Any piece"
                  clearable
                />
              </div>
            )}
          />
          <Controller
            name="filters.budget"
            control={control}
            render={({ field, fieldState }) => (
              <Field label="Budget per piece" {...fieldStateProps(fieldState)}>
                <NumberField
                  ref={field.ref}
                  value={field.value ?? null}
                  onValueChange={(next) => field.onChange(next ?? undefined)}
                  onBlur={field.onBlur}
                  min={0}
                  step={500}
                  format={{ style: 'currency', currency: 'INR', maximumFractionDigits: 0 }}
                  locale="en-IN"
                  placeholder="No limit"
                />
              </Field>
            )}
          />
          <Controller
            name="filters.occasionIds"
            control={control}
            render={({ field }) => (
              <Field label="Occasions">
                <MultiCombobox
                  options={occasionOptions(data)}
                  value={field.value ?? []}
                  onValueChange={field.onChange}
                  placeholder="Any occasion"
                />
              </Field>
            )}
          />
          <Controller
            name="filters.textiles"
            control={control}
            render={({ field }) => (
              <Field label="Fabric">
                <MultiCombobox
                  options={textileOptions}
                  value={field.value ?? []}
                  onValueChange={field.onChange}
                  placeholder="Any fabric"
                />
              </Field>
            )}
          />
        </FormGrid>
        <Controller
          name="filters.seasons"
          control={control}
          render={({ field }) => (
            <Field label="Season">
              <ChipGroup
                aria-label="Season"
                options={toOptions(SEASONS, seasonLabels)}
                value={field.value ?? []}
                onValueChange={field.onChange}
              />
            </Field>
          )}
        />
        <Controller
          name="filters.colors"
          control={control}
          render={({ field }) => (
            <Field label="Colour">
              <ChipGroup
                aria-label="Colour"
                options={COLOR_FAMILIES.map((family) => ({
                  value: family,
                  label: colorFamilyLabels[family],
                  icon: <Swatch color={{ family }} size={10} />,
                }))}
                value={field.value ?? []}
                onValueChange={field.onChange}
              />
            </Field>
          )}
        />
      </Section>

      <button
        type="button"
        onClick={() => setMore((open) => !open)}
        className="text-sm font-medium inline-flex w-fit items-center gap-1.5 border border-muted-foreground/40 px-3 py-2 text-muted-foreground hover:border-foreground hover:text-foreground"
        aria-expanded={more}
      >
        <ChevronDown size={12} className={cn('transition-transform', more && 'rotate-180')} />
        {more ? 'Fewer details' : 'More details'}
      </button>

      {more && (
        <Section title="More details">
          <FormGrid>
            <Controller
              name="filters.brandIds"
              control={control}
              render={({ field }) => (
                <Field label="Brands to try first">
                  <MultiCombobox
                    options={brandOptions(data)}
                    value={field.value ?? []}
                    onValueChange={field.onChange}
                    placeholder="Any brand"
                  />
                </Field>
              )}
            />
            <Controller
              name="filters.pairsWith"
              control={control}
              render={({ field }) => (
                <Field label="Goes with">
                  <MultiCombobox
                    options={itemOptions}
                    value={field.value ?? []}
                    onValueChange={field.onChange}
                    placeholder="Pieces you have"
                  />
                </Field>
              )}
            />
          </FormGrid>
          <Controller
            name="filters.fits"
            control={control}
            render={({ field }) => (
              <Field label="Fit">
                <ChipGroup
                  aria-label="Fit"
                  options={toOptions(FITS, fitLabels)}
                  value={field.value ?? []}
                  onValueChange={field.onChange}
                />
              </Field>
            )}
          />
          <Controller
            name="filters.patterns"
            control={control}
            render={({ field }) => (
              <Field label="Pattern">
                <ChipGroup
                  aria-label="Pattern"
                  options={toOptions(PATTERNS, patternLabels)}
                  value={field.value ?? []}
                  onValueChange={field.onChange}
                />
              </Field>
            )}
          />
          <div className="grid grid-cols-2 gap-x-5 gap-y-4">
            <Controller
              name="filters.sleeve"
              control={control}
              render={({ field }) => (
                <Field label="Sleeve">
                  <ChoiceChips
                    aria-label="Sleeve"
                    options={toOptions(SLEEVES, sleeveLabels)}
                    value={field.value ?? null}
                    onValueChange={(next) => field.onChange(next ?? undefined)}
                  />
                </Field>
              )}
            />
            <Controller
              name="filters.tiers"
              control={control}
              render={({ field }) => (
                <Field label="Quality">
                  <ChipGroup
                    aria-label="Quality"
                    options={toOptions(TIERS, tierLabels)}
                    value={field.value ?? []}
                    onValueChange={field.onChange}
                  />
                </Field>
              )}
            />
            <Controller
              name="filters.retailers"
              control={control}
              render={({ field }) => (
                <Field label="Shop at">
                  <ChipGroup
                    aria-label="Shop at"
                    options={toOptions(
                      Object.keys(retailerLabels) as RequestRetailer[],
                      retailerLabels,
                    )}
                    value={field.value ?? []}
                    onValueChange={field.onChange}
                  />
                </Field>
              )}
            />
            <Controller
              name="filters.count"
              control={control}
              render={({ field }) => (
                <Field label="Options to find">
                  <ChoiceChips
                    aria-label="Options to find"
                    options={countOptions}
                    value={String(field.value ?? 4)}
                    onValueChange={(next) => field.onChange(next ? Number(next) : 4)}
                  />
                </Field>
              )}
            />
          </div>
        </Section>
      )}

      <p className="border-t border-border pt-5 text-xs text-muted-foreground">
        Claude also gets your body stats, sizes and goals from{' '}
        <Link
          to="/profile"
          className="text-foreground underline underline-offset-2"
          onClick={onDone}
        >
          My profile
        </Link>
        .
      </p>

      <details className="group border-t border-border pt-5">
        <summary className="text-sm font-medium cursor-pointer text-muted-foreground hover:text-foreground">
          The prompt Claude gets
        </summary>
        <pre className="mt-4 max-h-80 overflow-auto bg-muted p-4 text-[11px] leading-5 whitespace-pre-wrap text-muted-foreground">
          {preview}
        </pre>
      </details>
    </form>
  )
}

export function RequestItemDialog({
  open,
  onOpenChange,
  data,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  data: ClosetData
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title="Request an item"
        description="Describe it in your words and add tags; Claude researches real products for you to review."
        size="xl"
        footer={
          <>
            <Button onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" form="request-form" variant="primary" icon={Send}>
              Send to Claude
            </Button>
          </>
        }
      >
        {open && <RequestForm data={data} onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  )
}
