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
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/display'
import {
  Item,
  ItemActions,
  ItemContent,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from '@/components/ui/item'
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
    else void navigate({ to: '/stylist' })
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
            <Link to="/stylist" className={buttonClasses('ghost')}>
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
        <Card className="sticky top-10 max-h-[calc(100dvh-14rem)]">
          <CardHeader>
            <CardTitle>Your outfit</CardTitle>
          </CardHeader>
          <CardContent className="min-h-0 overflow-y-auto">
            <form
              id="outfit-form"
              noValidate
              onSubmit={(event) => void submit(event)}
              className="flex flex-col gap-5"
            >
              {selectedItems.length === 0 ? (
                <p className="text-sm text-muted-foreground">No pieces yet.</p>
              ) : (
                <ItemGroup className="gap-2">
                  {selectedItems.map((item) => (
                    <Item key={item.id} size="sm" variant="outline">
                      <ItemMedia variant="image">
                        <ItemVisual item={item} className="size-full rounded-none" />
                      </ItemMedia>
                      <ItemContent className="min-w-0">
                        <ItemTitle className="w-full truncate">{item.name}</ItemTitle>
                      </ItemContent>
                      <ItemActions>
                        <IconButton
                          icon={X}
                          size="sm"
                          label={`Remove ${item.name}`}
                          onClick={() => toggle(item.id)}
                        />
                      </ItemActions>
                    </Item>
                  ))}
                </ItemGroup>
              )}
              {formState.errors.itemIds?.message && (
                <p className="text-sm text-destructive">{formState.errors.itemIds.message}</p>
              )}
              <Controller
                name="name"
                control={control}
                render={({ field, fieldState }) => (
                  <Field label="Name" {...fieldStateProps(fieldState)}>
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
                  <Field label="Occasions" {...fieldStateProps(fieldState)}>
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
                  <Field label="Tags" {...fieldStateProps(fieldState)}>
                    <MultiCombobox
                      options={tagOptions}
                      value={field.value ?? []}
                      onValueChange={field.onChange}
                      onCreate={(text) =>
                        field.onChange([...(field.value ?? []), text.toLowerCase()])
                      }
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
                  <Field label="Rating">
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
                  <Field label="Notes" {...fieldStateProps(fieldState)}>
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
          </CardContent>
        </Card>
      </div>
    </Page>
  )
}
