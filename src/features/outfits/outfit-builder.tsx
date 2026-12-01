import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useCanGoBack, useNavigate, useRouter } from '@tanstack/react-router'
import { ArrowLeft, X } from 'lucide-react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import type { Outfit, OutfitInput, OutfitInputData } from '#shared/model/schema.ts'
import { OutfitInputSchema } from '#shared/model/schema.ts'
import { Page } from '@/components/layout/page'
import { Button, buttonClasses, IconButton } from '@/components/ui/button'
import { MultiCombobox } from '@/components/ui/combobox'
import { Field, Input, Textarea } from '@/components/ui/field'
import { RatingInput } from '@/components/ui/rating'
import { toast } from '@/components/ui/toast'
import { useSaveOutfit } from '@/lib/api/queries'
import { fieldStateProps } from '@/lib/form'
import { plural } from '@/lib/format'
import { ItemPicker } from '@/common/item-picker'
import { ItemVisual } from '@/common/item-visual'
import { occasionOptions } from '@/common/options'
import { useClosetData } from '@/common/closet-data'
import { outfitItems, outfitTitle } from '@/common/outfit-items'

function inputOf(outfit: Outfit): OutfitInput {
  const { id: _id, createdAt: _createdAt, ...input } = outfit
  return input
}

type OutfitBuilderProps = {
  outfit?: Outfit
  initialItemIds?: string[]
}

export function OutfitBuilder({ outfit, initialItemIds = [] }: OutfitBuilderProps) {
  const data = useClosetData()
  const navigate = useNavigate()
  const router = useRouter()
  const canGoBack = useCanGoBack()
  const saveOutfit = useSaveOutfit()

  const { control, handleSubmit, setValue, formState } = useForm<
    OutfitInput,
    unknown,
    OutfitInputData
  >({
    resolver: zodResolver(OutfitInputSchema),
    defaultValues: outfit
      ? inputOf(outfit)
      : { itemIds: initialItemIds, occasionIds: [], tags: [] },
  })

  const itemIds = useWatch({ control, name: 'itemIds' })
  const selectedItems = outfitItems({ itemIds }, data)
  const candidates = data.items.filter(
    (item) => item.status !== 'retired' || itemIds.includes(item.id),
  )
  const tagOptions = [...new Set(data.outfits.flatMap((entry) => entry.tags))]
    .sort()
    .map((tag) => ({ value: tag, label: tag }))

  const setItems = (next: string[]) =>
    setValue('itemIds', next, { shouldDirty: true, shouldValidate: formState.isSubmitted })
  const toggle = (id: string) =>
    setItems(itemIds.includes(id) ? itemIds.filter((other) => other !== id) : [...itemIds, id])

  const goBack = () => {
    if (canGoBack) router.history.back()
    else void navigate({ to: '/outfits' })
  }

  const submit = handleSubmit((input) =>
    saveOutfit.mutate(
      { id: outfit?.id, input },
      {
        onSuccess: (saved) => {
          toast.success(
            outfit ? `Saved “${outfitTitle(saved)}”` : `Created “${outfitTitle(saved)}”`,
          )
          void navigate({ to: '/outfits/$outfitId', params: { outfitId: saved.id }, replace: true })
        },
      },
    ),
  )

  return (
    <Page
      title={outfit ? `Edit ${outfitTitle(outfit)}` : 'New outfit'}
      subtitle={plural(itemIds.length, 'piece') + ' selected'}
      leading={<IconButton icon={ArrowLeft} label="Back" onClick={goBack} />}
      actions={
        <>
          {outfit ? (
            <Link
              to="/outfits/$outfitId"
              params={{ outfitId: outfit.id }}
              className={buttonClasses('ghost')}
            >
              Cancel
            </Link>
          ) : (
            <Link to="/outfits" className={buttonClasses('ghost')}>
              Cancel
            </Link>
          )}
          <Button
            type="submit"
            form="outfit-form"
            variant="primary"
            disabled={saveOutfit.isPending}
            focusableWhenDisabled
          >
            {outfit ? 'Save changes' : 'Save outfit'}
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-[minmax(0,1fr)_22rem] items-start gap-10">
        <ItemPicker
          data={data}
          candidates={candidates}
          selected={itemIds}
          onToggle={toggle}
          showScope
        />
        <form
          id="outfit-form"
          noValidate
          onSubmit={(event) => void submit(event)}
          className="sticky top-32 flex max-h-[calc(100dvh-9rem)] flex-col gap-5 overflow-y-auto border border-line p-6"
        >
          <h2 className="label-caps">Your outfit</h2>
          {selectedItems.length === 0 ? (
            <p className="text-sm text-fg-muted">Pick pieces on the left to build the look.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-line border-y border-line">
              {selectedItems.map((item) => (
                <li key={item.id} className="flex items-center gap-3 py-2">
                  <ItemVisual
                    item={item}
                    showNoPhotoMark={false}
                    className="aspect-[2/3] w-9 shrink-0"
                  />
                  <span className="min-w-0 flex-1 truncate text-[11px] tracking-[0.06em] uppercase">
                    {item.name}
                  </span>
                  <IconButton
                    icon={X}
                    size="sm"
                    label={`Remove ${item.name}`}
                    onClick={() => toggle(item.id)}
                  />
                </li>
              ))}
            </ul>
          )}
          {formState.errors.itemIds?.message && (
            <p className="text-xs text-danger">{formState.errors.itemIds.message}</p>
          )}
          <Controller
            name="name"
            control={control}
            render={({ field, fieldState }) => (
              <Field label="Name" optional {...fieldStateProps(fieldState)}>
                <Input
                  ref={field.ref}
                  value={field.value ?? ''}
                  onValueChange={field.onChange}
                  onBlur={field.onBlur}
                  placeholder="e.g. Friday office"
                />
              </Field>
            )}
          />
          <Controller
            name="occasionIds"
            control={control}
            render={({ field, fieldState }) => (
              <Field label="Occasions" optional {...fieldStateProps(fieldState)}>
                <MultiCombobox
                  options={occasionOptions(data)}
                  value={field.value ?? []}
                  onValueChange={field.onChange}
                  ref={field.ref}
                  onBlur={field.onBlur}
                  placeholder="e.g. Date"
                />
              </Field>
            )}
          />
          <Controller
            name="tags"
            control={control}
            render={({ field, fieldState }) => (
              <Field label="Tags" optional {...fieldStateProps(fieldState)}>
                <MultiCombobox
                  options={tagOptions}
                  value={field.value ?? []}
                  onValueChange={field.onChange}
                  onCreate={(text) => field.onChange([...(field.value ?? []), text.toLowerCase()])}
                  ref={field.ref}
                  onBlur={field.onBlur}
                  placeholder="e.g. summer"
                />
              </Field>
            )}
          />
          <Controller
            name="rating"
            control={control}
            render={({ field }) => (
              <Field label="Rating" optional>
                <RatingInput
                  value={field.value ?? null}
                  onValueChange={(next) => field.onChange(next ?? undefined)}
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
                  value={field.value ?? ''}
                  onValueChange={field.onChange}
                  onBlur={field.onBlur}
                  rows={3}
                />
              </Field>
            )}
          />
        </form>
      </div>
    </Page>
  )
}
