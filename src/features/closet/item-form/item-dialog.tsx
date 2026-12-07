import { zodResolver } from '@hookform/resolvers/zod'
import {
  CloudRainIcon,
  CloudSunIcon,
  SnowflakeIcon,
  SunIcon,
} from '@/components/icons/animated-icons'
import type { ReactNode } from 'react'
import { useCallback, useState } from 'react'
import type { ProductDraft } from './link-fill'
import { LinkFill, matchBrand, matchFamily } from './link-fill'
import type { Control } from 'react-hook-form'
import { Controller, useForm, useWatch } from 'react-hook-form'
import type {
  Item,
  ItemInput,
  ItemInputData,
  ItemStatus,
  Season,
  Weather,
} from '#shared/model/schema.ts'
import {
  FITS,
  ITEM_STATUSES,
  ItemInputSchema,
  PATTERNS,
  SEASONS,
  SLEEVES,
  TIERS,
  WEATHERS,
} from '#shared/model/schema.ts'
import { Button } from '@/components/ui/button'
import { ChipGroup, ChoiceChips } from '@/components/ui/choice'
import { Combobox, MultiCombobox } from '@/components/ui/combobox'
import { Dialog, DialogClose, DialogContent } from '@/components/ui/dialog'
import { Field, FormGrid, Input, Textarea } from '@/components/ui/field'
import { NumberField } from '@/components/ui/number-field'
import type { Option } from '@/components/ui/option'
import { Select } from '@/components/ui/select'
import { toast } from '@/components/ui/toast'
import { useCreateBrand, useSaveItem } from '@/lib/api/queries'
import { fieldStateProps } from '@/lib/form'
import {
  fitLabels,
  patternLabels,
  sleeveLabels,
  statusLabels,
  tierLabels,
  toOptions,
  seasonLabels,
  seasonMonths,
  weatherLabels,
} from '@/common/labels'
import { SeasonDot } from '@/common/tones'
import {
  brandOptions,
  categoryOptions,
  materialOptions,
  occasionOptions,
  purchaseMonthOptions,
  tagOptions,
} from '@/common/options'
import type { ClosetData } from '@/common/closet-data'
import { AttributesField } from './attributes-field'
import { ColorsField } from './colors-field'
import { PhotoField } from './photo-field'

const weatherIcons: Record<Weather, ReactNode> = {
  hot: <SunIcon size={15} className="flex" />,
  mild: <CloudSunIcon size={15} className="flex" />,
  cold: <SnowflakeIcon size={15} className="flex" />,
  rainy: <CloudRainIcon size={15} className="flex" />,
}

const seasonOptions: Option<Season>[] = SEASONS.map((season) => ({
  value: season,
  label: seasonLabels[season],
  icon: <SeasonDot season={season} />,
}))

const weatherOptions: Option<Weather>[] = WEATHERS.map((weather) => ({
  value: weather,
  label: weatherLabels[weather],
  icon: weatherIcons[weather],
}))

const statusOptions = toOptions(ITEM_STATUSES, statusLabels)
const fitOptions = toOptions(FITS, fitLabels)
const sleeveOptions = toOptions(SLEEVES, sleeveLabels)
const patternOptions = toOptions(PATTERNS, patternLabels)
const tierOptions = toOptions(TIERS, tierLabels)

function inputOf(item: Item): ItemInput {
  const { id: _id, createdAt: _createdAt, updatedAt: _updatedAt, ...input } = item
  return input
}

function blankItem(status: ItemStatus): ItemInput {
  return {
    name: '',
    categoryId: '',
    colors: [],
    materials: [],
    occasionIds: [],
    weather: [],
    seasons: [],
    tags: [],
    quantity: 1,
    status,
    attributes: {},
    imageIds: [],
  }
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4 border-t border-border pt-5 first:border-t-0 first:pt-0">
      <h3 className="text-sm font-medium">{title}</h3>
      {children}
    </section>
  )
}

function SleeveField({ control, data }: { control: Control<ItemInput>; data: ClosetData }) {
  const categoryId = useWatch({ control, name: 'categoryId' })
  const group = data.lookups.categories.get(categoryId)?.group
  if (group !== 'tops' && group !== 'outerwear' && group !== 'innerwear') return null
  return (
    <Controller
      name="sleeve"
      control={control}
      render={({ field, fieldState }) => (
        <Field label="Sleeve" {...fieldStateProps(fieldState)}>
          <ChoiceChips
            aria-label="Sleeve"
            options={sleeveOptions}
            value={field.value ?? null}
            onValueChange={(next) => field.onChange(next ?? undefined)}
          />
        </Field>
      )}
    />
  )
}

type ItemFormProps = {
  item?: Item
  defaultStatus: ItemStatus
  data: ClosetData
  onDone: () => void
}

function ItemForm({ item, defaultStatus, data, onDone }: ItemFormProps) {
  const saveItem = useSaveItem()
  const createBrand = useCreateBrand()
  const [uploading, setUploading] = useState(false)
  const onUploadingChange = useCallback((value: boolean) => setUploading(value), [])

  const { control, handleSubmit, setValue, getValues } = useForm<ItemInput, unknown, ItemInputData>(
    {
      resolver: zodResolver(ItemInputSchema),
      defaultValues: item ? inputOf(item) : blankItem(defaultStatus),
    },
  )
  const status = useWatch({ control, name: 'status' })
  const [showMore, setShowMore] = useState(false)

  const fill = (draft: ProductDraft) => {
    const dirty = { shouldDirty: true }
    const brand = matchBrand(draft.brand, data.brands)
    const family = matchFamily(draft.color)
    if (!getValues('name') && draft.productName) setValue('name', draft.productName, dirty)
    if (draft.productName) setValue('productName', draft.productName, dirty)
    setValue('link', draft.link, dirty)
    if (draft.articleNo) setValue('articleNo', draft.articleNo, dirty)
    if (draft.price !== undefined) setValue('price', draft.price, dirty)
    if (brand) setValue('brandId', brand.id, dirty)
    if (draft.materials.length > 0) setValue('materials', draft.materials, dirty)
    if (family && (getValues('colors') ?? []).length === 0)
      setValue('colors', [{ family, name: draft.color }], dirty)
    if (draft.imageIds.length > 0)
      setValue('imageIds', [...(getValues('imageIds') ?? []), ...draft.imageIds], dirty)
    const found = [
      draft.imageIds.length > 0 && 'photos',
      draft.price !== undefined && 'price',
      brand && 'brand',
      draft.articleNo && 'article no.',
    ].filter(Boolean)
    toast.success('Filled from the link', {
      description:
        found.length > 0 ? `Found ${found.join(', ')}. Check the rest.` : 'Check the rest.',
    })
  }

  const submit = handleSubmit((input) => {
    saveItem.mutate(
      { id: item?.id, input },
      {
        onSuccess: (saved) => {
          toast.success(item ? `Saved “${saved.name}”` : `Added “${saved.name}”`)
          onDone()
        },
      },
    )
  })

  return (
    <DialogContent
      size="lg"
      title={item ? `Edit ${item.name}` : 'Add an item'}
      footer={
        <>
          {uploading && (
            <span className="mr-auto text-sm text-muted-foreground">Uploading photos…</span>
          )}
          <DialogClose render={<Button />}>Cancel</DialogClose>
          <Button
            type="submit"
            form="item-form"
            variant="primary"
            disabled={uploading || saveItem.isPending}
            focusableWhenDisabled
          >
            {item ? 'Save changes' : status === 'wishlist' ? 'Add to wishlist' : 'Add to closet'}
          </Button>
        </>
      }
    >
      <form
        id="item-form"
        noValidate
        onSubmit={(event) => void submit(event)}
        className="flex flex-col gap-6"
      >
        {!item && <LinkFill onFill={fill} />}
        <Section title="Photos">
          <Controller
            name="imageIds"
            control={control}
            render={({ field }) => (
              <PhotoField
                value={field.value ?? []}
                onChange={field.onChange}
                onUploadingChange={onUploadingChange}
              />
            )}
          />
        </Section>

        <Section title="Basics">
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
                  placeholder="e.g. Off-white tee"
                  autoFocus={!item}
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
                    options={categoryOptions(data)}
                    value={field.value || null}
                    onValueChange={(next) => field.onChange(next ?? '')}
                    inputRef={field.ref}
                    onBlur={field.onBlur}
                    placeholder="Choose a category"
                  />
                </Field>
              )}
            />
            <Controller
              name="brandId"
              control={control}
              render={({ field, fieldState }) => (
                <Field label="Brand" {...fieldStateProps(fieldState)}>
                  <Combobox
                    options={brandOptions(data)}
                    value={field.value ?? null}
                    onValueChange={(next) => field.onChange(next ?? undefined)}
                    onCreate={(name) =>
                      createBrand.mutate(
                        { name },
                        {
                          onSuccess: (brand) =>
                            setValue('brandId', brand.id, { shouldDirty: true }),
                        },
                      )
                    }
                    ref={field.ref}
                    onBlur={field.onBlur}
                    placeholder="Search or add a brand"
                  />
                </Field>
              )}
            />
            <Controller
              name="status"
              control={control}
              render={({ field, fieldState }) => (
                <Field {...fieldStateProps(fieldState)}>
                  <Select
                    label="Status"
                    options={statusOptions}
                    value={field.value ?? 'active'}
                    onValueChange={(next) => field.onChange(next ?? 'active')}
                    inputRef={field.ref}
                    onBlur={field.onBlur}
                  />
                </Field>
              )}
            />
            <Controller
              name="size"
              control={control}
              render={({ field, fieldState }) => (
                <Field label="Size" {...fieldStateProps(fieldState)}>
                  <Input
                    ref={field.ref}
                    value={field.value ?? ''}
                    onValueChange={field.onChange}
                    onBlur={field.onBlur}
                    placeholder="e.g. L, 34/32, UK 9"
                  />
                </Field>
              )}
            />
          </FormGrid>
        </Section>

        <Section title="Look">
          <Controller
            name="colors"
            control={control}
            render={({ field, fieldState }) => (
              <Field label="Colours" {...fieldStateProps(fieldState)}>
                <ColorsField value={field.value ?? []} onChange={field.onChange} />
              </Field>
            )}
          />
          <Controller
            name="pattern"
            control={control}
            render={({ field, fieldState }) => (
              <Field label="Pattern" {...fieldStateProps(fieldState)}>
                <ChoiceChips
                  aria-label="Pattern"
                  options={patternOptions}
                  value={field.value ?? null}
                  onValueChange={(next) => field.onChange(next ?? undefined)}
                />
              </Field>
            )}
          />
          <Controller
            name="fit"
            control={control}
            render={({ field, fieldState }) => (
              <Field label="Fit" {...fieldStateProps(fieldState)}>
                <ChoiceChips
                  aria-label="Fit"
                  options={fitOptions}
                  value={field.value ?? null}
                  onValueChange={(next) => field.onChange(next ?? undefined)}
                />
              </Field>
            )}
          />
          <SleeveField control={control} data={data} />
          <Controller
            name="materials"
            control={control}
            render={({ field, fieldState }) => (
              <Field label="Materials" {...fieldStateProps(fieldState)}>
                <MultiCombobox
                  options={materialOptions(data.items)}
                  value={field.value ?? []}
                  onValueChange={field.onChange}
                  onCreate={(text) => field.onChange([...(field.value ?? []), text.toLowerCase()])}
                  ref={field.ref}
                  onBlur={field.onBlur}
                  placeholder="e.g. linen"
                />
              </Field>
            )}
          />
        </Section>

        <Section title="When to wear">
          <Controller
            name="occasionIds"
            control={control}
            render={({ field, fieldState }) => (
              <Field label="Occasions" {...fieldStateProps(fieldState)}>
                <MultiCombobox
                  options={occasionOptions(data)}
                  value={field.value ?? []}
                  onValueChange={field.onChange}
                  ref={field.ref}
                  onBlur={field.onBlur}
                  placeholder="e.g. Office, Date"
                />
              </Field>
            )}
          />
          <Controller
            name="weather"
            control={control}
            render={({ field, fieldState }) => (
              <Field label="Weather" {...fieldStateProps(fieldState)}>
                <ChipGroup
                  aria-label="Weather"
                  options={weatherOptions}
                  value={field.value ?? []}
                  onValueChange={field.onChange}
                />
              </Field>
            )}
          />
          <Controller
            name="seasons"
            control={control}
            render={({ field, fieldState }) => (
              <Field
                label="Seasons"

                description={seasonMonths}
                {...fieldStateProps(fieldState)}
              >
                <ChipGroup
                  aria-label="Seasons"
                  options={seasonOptions}
                  value={field.value ?? []}
                  onValueChange={field.onChange}
                />
              </Field>
            )}
          />
          <Controller
            name="tier"
            control={control}
            render={({ field, fieldState }) => (
              <Field label="Tier" {...fieldStateProps(fieldState)}>
                <ChoiceChips
                  aria-label="Tier"
                  options={tierOptions}
                  value={field.value ?? null}
                  onValueChange={(next) => field.onChange(next ?? undefined)}
                />
              </Field>
            )}
          />
          <Controller
            name="tags"
            control={control}
            render={({ field, fieldState }) => (
              <Field label="Tags" {...fieldStateProps(fieldState)}>
                <MultiCombobox
                  options={tagOptions(data.items)}
                  value={field.value ?? []}
                  onValueChange={field.onChange}
                  onCreate={(text) => field.onChange([...(field.value ?? []), text.toLowerCase()])}
                  ref={field.ref}
                  onBlur={field.onBlur}
                  placeholder="e.g. pleated, camp collar"
                />
              </Field>
            )}
          />
        </Section>

        <div>
          <Button size="sm" variant="ghost" onClick={() => setShowMore((shown) => !shown)}>
            {showMore ? 'Fewer details' : 'More: purchase, link and notes'}
          </Button>
        </div>
        {showMore && (
          <>
            <Section title="Purchase">
              <FormGrid>
                <Controller
                  name="price"
                  control={control}
                  render={({ field, fieldState }) => (
                    <Field label="Price per piece" {...fieldStateProps(fieldState)}>
                      <NumberField
                        value={field.value ?? null}
                        onValueChange={(next) => field.onChange(next ?? undefined)}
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
                        value={field.value ?? 1}
                        onValueChange={(next) => field.onChange(next ?? 1)}
                        ref={field.ref}
                        onBlur={field.onBlur}
                        min={1}
                        max={99}
                      />
                    </Field>
                  )}
                />
                <Controller
                  name="purchasedAt"
                  control={control}
                  render={({ field, fieldState }) => (
                    <Field {...fieldStateProps(fieldState)}>
                      <Select
                        label={
                          <>
                            Bought in<span className="ml-2 text-muted-foreground">Optional</span>
                          </>
                        }
                        options={purchaseMonthOptions(field.value)}
                        clearable
                        placeholder="Not set"
                        value={field.value ?? null}
                        onValueChange={(next) => field.onChange(next ?? undefined)}
                        inputRef={field.ref}
                        onBlur={field.onBlur}
                      />
                    </Field>
                  )}
                />
                <Controller
                  name="articleNo"
                  control={control}
                  render={({ field, fieldState }) => (
                    <Field label="Article no." {...fieldStateProps(fieldState)}>
                      <Input
                        ref={field.ref}
                        value={field.value ?? ''}
                        onValueChange={field.onChange}
                        onBlur={field.onBlur}
                      />
                    </Field>
                  )}
                />
              </FormGrid>
              <Controller
                name="productName"
                control={control}
                render={({ field, fieldState }) => (
                  <Field label="Product name" {...fieldStateProps(fieldState)}>
                    <Input
                      ref={field.ref}
                      value={field.value ?? ''}
                      onValueChange={field.onChange}
                      onBlur={field.onBlur}
                      placeholder="The maker's name, e.g. Supima Cotton Crew Neck T-Shirt"
                    />
                  </Field>
                )}
              />
              <Controller
                name="link"
                control={control}
                render={({ field, fieldState }) => (
                  <Field label="Link" {...fieldStateProps(fieldState)}>
                    <Input
                      type="url"
                      ref={field.ref}
                      value={field.value ?? ''}
                      onValueChange={field.onChange}
                      onBlur={field.onBlur}
                      placeholder="https://"
                    />
                  </Field>
                )}
              />
            </Section>

            <Section title="Notes">
              <Controller
                name="pairsWith"
                control={control}
                render={({ field, fieldState }) => (
                  <Field label="Pairs with" {...fieldStateProps(fieldState)}>
                    <Textarea
                      ref={field.ref}
                      value={field.value ?? ''}
                      onValueChange={field.onChange}
                      onBlur={field.onBlur}
                      rows={2}
                      placeholder="e.g. All bottoms, best with dark jeans"
                    />
                  </Field>
                )}
              />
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
                    />
                  </Field>
                )}
              />
              <Controller
                name="attributes"
                control={control}
                render={({ field }) => (
                  <Field label="Extra details" description="Key and value, e.g. Weight · 180 GSM">
                    <AttributesField value={field.value ?? {}} onChange={field.onChange} />
                  </Field>
                )}
              />
            </Section>
          </>
        )}
      </form>
    </DialogContent>
  )
}

type ItemDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  item?: Item
  defaultStatus?: ItemStatus
  data: ClosetData
}

export function ItemDialog({
  open,
  onOpenChange,
  item,
  defaultStatus = 'active',
  data,
}: ItemDialogProps) {
  const [closing, setClosing] = useState(false)
  const change = (next: boolean) => {
    if (!next) setClosing(true)
    onOpenChange(next)
  }
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => change(next)}
      onOpenChangeComplete={(isOpen) => {
        if (!isOpen) setClosing(false)
      }}
    >
      {(open || closing) && (
        <ItemForm
          item={item}
          defaultStatus={defaultStatus}
          data={data}
          onDone={() => change(false)}
        />
      )}
    </Dialog>
  )
}
